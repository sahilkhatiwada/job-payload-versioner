export { createMigrator } from "./core/migrator.js";
export type { Migrator } from "./core/migrator.js";
export { createVersionedPayload } from "./payload/create-payload.js";
export { serialize } from "./payload/serialize-payload.js";
export { deserialize } from "./payload/deserialize-payload.js";

export type {
  JsonPrimitive,
  JsonValue,
  VersionedPayload,
  MigrationFunction,
  MigrationDefinition,
  MigratorOptions,
  MigrateOptions,
  AppliedMigration,
  MigrationHistory,
  MigrationResult,
  MigrationInspection,
  DryRunResult,
  Validator,
} from "./types/index.js";

export { LognixError } from "./errors/base-error.js";
export {
  InvalidPayloadError,
  InvalidVersionError,
  MigrationNotFoundError,
  MigrationExecutionError,
  MigrationValidationError,
  DuplicateMigrationError,
  MigrationCycleError,
  UnsupportedVersionError,
} from "./errors/migration-error.js";
export { SerializationError } from "./errors/serialization-error.js";
