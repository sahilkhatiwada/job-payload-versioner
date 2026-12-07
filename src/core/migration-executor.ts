import type { JsonValue, MigrationHistory, MigrationResult, VersionedPayload } from "../types/index.js";
import type { MigrationRegistry } from "./migration-registry.js";
import {
  MigrationExecutionError,
  MigrationValidationError,
  MigrationNotFoundError,
} from "../errors/migration-error.js";
import { InvalidPayloadError } from "../errors/migration-error.js";
import { assertJsonValue, cloneJsonValue, deepFreeze } from "../validation/payload-validator.js";
import { inspectPayload } from "../payload/inspect-payload.js";

export async function executeMigrations(
  payload: VersionedPayload,
  targetVersion: number,
  registry: MigrationRegistry,
  currentVersion: number,
  options: { collectHistory: boolean; maxMigrations: number; maxDepth: number },
): Promise<MigrationResult> {
  const inspected = inspectPayload(payload);
  assertJsonValue(payload.data, { maxDepth: options.maxDepth });

  const sourceValidator = registry.getValidator(inspected.sourceVersion);
  if (sourceValidator) {
    const valid = await sourceValidator(cloneJsonValue(payload.data, options.maxDepth));
    if (!valid) {
      throw new MigrationValidationError(
        inspected.sourceVersion,
        "The source payload did not satisfy the registered validator.",
      );
    }
  }

  let data = cloneJsonValue(payload.data, options.maxDepth);
  let version = inspected.sourceVersion;
  const appliedMigrations: MigrationHistory["appliedMigrations"][number][] = [];

  if (inspected.sourceVersion === targetVersion) {
    const payloadResult = deepFreeze({ version, data });
    return {
      payload: payloadResult,
      history: {
        originalVersion: inspected.sourceVersion,
        currentVersion: targetVersion,
        appliedMigrations: [],
        status: "already-current",
      },
    };
  }

  if (version > targetVersion) {
    throw new InvalidPayloadError("Downgrade migrations are not supported.");
  }

  const count = targetVersion - version;
  if (count > options.maxMigrations) {
    throw new MigrationNotFoundError(
      inspected.sourceVersion,
      targetVersion,
      Array.from({ length: count }, (_, index) => [version + index, version + index + 1] as const),
    );
  }

  while (version < targetVersion) {
    const from = version;
    const to = version + 1;
    const definition = registry.get(from, to);
    if (!definition) {
      throw new MigrationNotFoundError(inspected.sourceVersion, targetVersion, [[from, to]]);
    }

    const started = Date.now();
    let next: JsonValue;
    try {
      next = await definition.migrate(data);
      assertJsonValue(next, { maxDepth: options.maxDepth });
    } catch (error) {
      if (error instanceof InvalidPayloadError) throw error;
      throw new MigrationExecutionError(from, to, error);
    }

    const validator = registry.getValidator(to);
    if (validator) {
      let valid: boolean;
      try {
        valid = await validator(cloneJsonValue(next, options.maxDepth));
      } catch (error) {
        throw new MigrationValidationError(to, "The registered validator threw an error.", {
          from,
          to,
          cause: error,
        });
      }
      if (!valid) {
        throw new MigrationValidationError(to, "The migrated payload did not satisfy the registered validator.", {
          from,
          to,
        });
      }
    }

    data = cloneJsonValue(next, options.maxDepth);
    version = to;
    const completed = Date.now();
    appliedMigrations.push({
      from,
      to,
      startedAt: new Date(started).toISOString(),
      completedAt: new Date(completed).toISOString(),
      durationMs: completed - started,
    });
  }

  const payloadResult = deepFreeze({ version, data });
  return {
    payload: payloadResult,
    history: {
      originalVersion: inspected.sourceVersion,
      currentVersion: targetVersion,
      appliedMigrations: options.collectHistory ? appliedMigrations : [],
      status: "migrated",
    },
  };
}
