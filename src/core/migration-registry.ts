import type { JsonValue, MigrationDefinition, Validator } from "../types/index.js";
import {
  DuplicateMigrationError,
  MigrationCycleError,
} from "../errors/migration-error.js";
import { assertPositiveVersion } from "./version-resolver.js";

export class MigrationRegistry {
  private readonly migrations = new Map<string, MigrationDefinition>();
  private readonly validators = new Map<number, Validator>();

  register<TFrom extends JsonValue, TTo extends JsonValue>(
    definition: MigrationDefinition<TFrom, TTo>,
  ): void {
    assertPositiveVersion(definition.from, "Source migration version");
    assertPositiveVersion(definition.to, "Target migration version");
    if (definition.to !== definition.from + 1) {
      throw new MigrationCycleError(definition.from, definition.to);
    }
    if (typeof definition.migrate !== "function") {
      throw new MigrationCycleError(definition.from, definition.to);
    }
    const key = `${definition.from}:${definition.to}`;
    if (this.migrations.has(key)) {
      throw new DuplicateMigrationError(definition.from, definition.to);
    }
    this.migrations.set(key, definition as unknown as MigrationDefinition);
  }

  get(from: number, to: number): MigrationDefinition | undefined {
    return this.migrations.get(`${from}:${to}`);
  }

  registerValidator(version: number, validator: Validator): void {
    assertPositiveVersion(version, "Validator version");
    if (typeof validator !== "function") {
      throw new MigrationCycleError(version, version);
    }
    this.validators.set(version, validator);
  }

  getValidator(version: number): Validator | undefined {
    return this.validators.get(version);
  }

  size(): number {
    return this.migrations.size;
  }
}
