export type JsonPrimitive = string | number | boolean | null;
export type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface VersionedPayload<TData extends JsonValue = JsonValue> {
  readonly version: number;
  readonly data: TData;
}

export type MigrationFunction<
  TFrom extends JsonValue,
  TTo extends JsonValue,
> = (data: TFrom) => TTo | Promise<TTo>;

export interface MigrationDefinition<
  TFrom extends JsonValue = JsonValue,
  TTo extends JsonValue = JsonValue,
> {
  readonly from: number;
  readonly to: number;
  readonly migrate: MigrationFunction<TFrom, TTo>;
}

export interface MigratorOptions {
  readonly currentVersion: number;
  readonly collectHistory?: boolean;
  readonly maxMigrations?: number;
  readonly maxDepth?: number;
}

export interface MigrateOptions {
  readonly targetVersion?: number;
  readonly collectHistory?: boolean;
}

export interface AppliedMigration {
  readonly from: number;
  readonly to: number;
  readonly startedAt: string;
  readonly completedAt: string;
  readonly durationMs: number;
}

export interface MigrationHistory {
  readonly originalVersion: number;
  readonly currentVersion: number;
  readonly appliedMigrations: readonly AppliedMigration[];
  readonly status: "migrated" | "already-current";
}

export interface MigrationResult<TData extends JsonValue = JsonValue> {
  readonly payload: VersionedPayload<TData>;
  readonly history: MigrationHistory;
}

export interface MigrationInspection {
  readonly sourceVersion: number;
  readonly currentVersion: number;
  readonly targetVersion: number;
  readonly migrationRequired: boolean;
  readonly migrationPathAvailable: boolean;
  readonly requiredTransitions: readonly (readonly [number, number])[];
  readonly missingTransitions: readonly (readonly [number, number])[];
}

export interface DryRunResult {
  readonly sourceVersion: number;
  readonly targetVersion: number;
  readonly migrationRequired: boolean;
  readonly plannedTransitions: readonly (readonly [number, number])[];
  readonly missingTransitions: readonly (readonly [number, number])[];
  readonly warning: "Migration functions are developer code and may have side effects.";
}

export type Validator = (data: JsonValue) => boolean | Promise<boolean>;
