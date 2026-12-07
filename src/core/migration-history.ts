import type { AppliedMigration, MigrationHistory } from "../types/index.js";

export function createMigrationHistory(
  originalVersion: number,
  currentVersion: number,
  appliedMigrations: readonly AppliedMigration[],
  status: MigrationHistory["status"],
): MigrationHistory {
  return Object.freeze({
    originalVersion,
    currentVersion,
    appliedMigrations: Object.freeze([...appliedMigrations]),
    status,
  });
}
