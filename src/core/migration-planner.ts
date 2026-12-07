import type { MigrationInspection, VersionedPayload } from "../types/index.js";
import type { MigrationRegistry } from "./migration-registry.js";
import { UnsupportedVersionError } from "../errors/migration-error.js";
import { assertPositiveVersion } from "./version-resolver.js";

export function planMigration(
  payload: VersionedPayload,
  registry: MigrationRegistry,
  currentVersion: number,
  targetVersion: number,
): MigrationInspection {
  assertPositiveVersion(payload.version, "Payload version");
  assertPositiveVersion(targetVersion, "Target version");
  if (payload.version > currentVersion) {
    throw new UnsupportedVersionError(payload.version, currentVersion);
  }
  if (targetVersion > currentVersion) {
    throw new UnsupportedVersionError(targetVersion, currentVersion);
  }
  if (targetVersion < payload.version) {
    throw new UnsupportedVersionError(payload.version, targetVersion);
  }

  const requiredTransitions: (readonly [number, number])[] = [];
  const missingTransitions: (readonly [number, number])[] = [];
  for (let version = payload.version; version < targetVersion; version += 1) {
    const transition = [version, version + 1] as const;
    requiredTransitions.push(transition);
    if (!registry.get(version, version + 1)) missingTransitions.push(transition);
  }
  return {
    sourceVersion: payload.version,
    currentVersion,
    targetVersion,
    migrationRequired: payload.version !== targetVersion,
    migrationPathAvailable: missingTransitions.length === 0,
    requiredTransitions,
    missingTransitions,
  };
}
