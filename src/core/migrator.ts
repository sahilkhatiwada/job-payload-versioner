import type {
  DryRunResult,
  JsonValue,
  MigrateOptions,
  MigrationDefinition,
  MigrationInspection,
  MigrationResult,
  MigratorOptions,
  Validator,
  VersionedPayload,
} from "../types/index.js";
import { MigrationRegistry } from "./migration-registry.js";
import { planMigration } from "./migration-planner.js";
import { executeMigrations } from "./migration-executor.js";
import { assertPositiveVersion } from "./version-resolver.js";
import { inspectPayload } from "../payload/inspect-payload.js";

export function createMigrator(options: MigratorOptions) {
  assertPositiveVersion(options.currentVersion, "Current version");
  const maxMigrations = options.maxMigrations ?? 100;
  const maxDepth = options.maxDepth ?? 100;
  assertPositiveVersion(maxMigrations, "Maximum migration count");
  assertPositiveVersion(maxDepth, "Maximum payload depth");
  const registry = new MigrationRegistry();
  const collectHistoryDefault = options.collectHistory ?? true;

  return {
    register<TFrom extends JsonValue, TTo extends JsonValue>(
      definition: MigrationDefinition<TFrom, TTo>,
    ): void {
      registry.register(definition);
    },

    registerValidator(version: number, validator: Validator): void {
      registry.registerValidator(version, validator);
    },

    inspect(payload: VersionedPayload): MigrationInspection {
      const inspected = inspectPayload(payload);
      return planMigration(
        { version: inspected.sourceVersion, data: inspected.data },
        registry,
        options.currentVersion,
        options.currentVersion,
      );
    },

    async migrate<TData extends JsonValue = JsonValue>(
      payload: VersionedPayload<TData>,
      migrateOptions: MigrateOptions = {},
    ): Promise<MigrationResult<JsonValue>> {
      const targetVersion = migrateOptions.targetVersion ?? options.currentVersion;
      const inspected = inspectPayload(payload);
      const plan = planMigration(
        { version: inspected.sourceVersion, data: inspected.data },
        registry,
        options.currentVersion,
        targetVersion,
      );
      if (!plan.migrationPathAvailable) {
        const { MigrationNotFoundError } = await import("../errors/migration-error.js");
        throw new MigrationNotFoundError(
          plan.sourceVersion,
          plan.targetVersion,
          plan.missingTransitions,
        );
      }
      return executeMigrations(
        payload,
        targetVersion,
        registry,
        options.currentVersion,
        {
          collectHistory: migrateOptions.collectHistory ?? collectHistoryDefault,
          maxMigrations,
          maxDepth,
        },
      );
    },

    async dryRun(payload: VersionedPayload): Promise<DryRunResult> {
      const inspected = inspectPayload(payload);
      const plan = planMigration(
        { version: inspected.sourceVersion, data: inspected.data },
        registry,
        options.currentVersion,
        options.currentVersion,
      );
      return {
        sourceVersion: plan.sourceVersion,
        targetVersion: plan.targetVersion,
        migrationRequired: plan.migrationRequired,
        plannedTransitions: plan.requiredTransitions,
        missingTransitions: plan.missingTransitions,
        warning: "Migration functions are developer code and may have side effects.",
      };
    },
  };
}

export type Migrator = ReturnType<typeof createMigrator>;
