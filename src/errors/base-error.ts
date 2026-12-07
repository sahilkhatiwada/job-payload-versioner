export type LognixErrorCode =
  | "INVALID_PAYLOAD"
  | "INVALID_VERSION"
  | "MIGRATION_NOT_FOUND"
  | "MIGRATION_EXECUTION_FAILED"
  | "MIGRATION_VALIDATION_FAILED"
  | "DUPLICATE_MIGRATION"
  | "MIGRATION_CYCLE"
  | "UNSUPPORTED_VERSION"
  | "SERIALIZATION_FAILED";

export interface LognixErrorOptions {
  readonly sourceVersion?: number;
  readonly targetVersion?: number;
  readonly from?: number;
  readonly to?: number;
  readonly cause?: unknown;
}

export class LognixError extends Error {
  readonly code: LognixErrorCode;
  readonly sourceVersion?: number;
  readonly targetVersion?: number;
  readonly migrationStep?: { readonly from: number; readonly to: number };

  constructor(
    code: LognixErrorCode,
    message: string,
    options: LognixErrorOptions = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "LognixError";
    this.code = code;
    if (options.sourceVersion !== undefined) this.sourceVersion = options.sourceVersion;
    if (options.targetVersion !== undefined) this.targetVersion = options.targetVersion;
    if (options.from !== undefined && options.to !== undefined) {
      this.migrationStep = { from: options.from, to: options.to };
    }
  }
}
