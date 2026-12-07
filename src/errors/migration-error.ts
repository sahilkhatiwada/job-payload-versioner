import { LognixError } from "./base-error.js";

export class InvalidPayloadError extends LognixError {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super("INVALID_PAYLOAD", message, options);
    this.name = "InvalidPayloadError";
  }
}

export class InvalidVersionError extends LognixError {
  constructor(message: string, options: { sourceVersion?: number; targetVersion?: number } = {}) {
    super("INVALID_VERSION", message, options);
    this.name = "InvalidVersionError";
  }
}

export class MigrationNotFoundError extends LognixError {
  constructor(sourceVersion: number, targetVersion: number, missing: readonly (readonly [number, number])[]) {
    const missingText = missing.map(([from, to]) => `${from}->${to}`).join(", ");
    super(
      "MIGRATION_NOT_FOUND",
      `No migration path exists from version ${sourceVersion} to ${targetVersion}. Missing transitions: ${missingText || "none"}.`,
      { sourceVersion, targetVersion },
    );
    this.name = "MigrationNotFoundError";
  }
}

export class MigrationExecutionError extends LognixError {
  constructor(from: number, to: number, cause: unknown) {
    super("MIGRATION_EXECUTION_FAILED", `Migration from version ${from} to ${to} failed.`, {
      sourceVersion: from,
      targetVersion: to,
      from,
      to,
      cause,
    });
    this.name = "MigrationExecutionError";
  }
}

export class MigrationValidationError extends LognixError {
  constructor(version: number, message: string, options: { from?: number; to?: number; cause?: unknown } = {}) {
    super("MIGRATION_VALIDATION_FAILED", `Payload validation failed at version ${version}: ${message}`, {
      targetVersion: version,
      sourceVersion: options.from ?? version,
      ...(options.from === undefined ? {} : { from: options.from }),
      ...(options.to === undefined ? {} : { to: options.to }),
      ...(options.cause === undefined ? {} : { cause: options.cause }),
    });
    this.name = "MigrationValidationError";
  }
}

export class DuplicateMigrationError extends LognixError {
  constructor(from: number, to: number) {
    super("DUPLICATE_MIGRATION", `A migration from version ${from} to ${to} is already registered.`, {
      from,
      to,
      sourceVersion: from,
      targetVersion: to,
    });
    this.name = "DuplicateMigrationError";
  }
}

export class MigrationCycleError extends LognixError {
  constructor(from: number, to: number) {
    super("MIGRATION_CYCLE", `Migration cycle or conflicting transition detected: ${from}->${to}.`, {
      from,
      to,
    });
    this.name = "MigrationCycleError";
  }
}

export class UnsupportedVersionError extends LognixError {
  constructor(version: number, currentVersion: number) {
    super("UNSUPPORTED_VERSION", `Payload version ${version} is not supported; the current version is ${currentVersion}.`, {
      sourceVersion: version,
      targetVersion: currentVersion,
    });
    this.name = "UnsupportedVersionError";
  }
}
