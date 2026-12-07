import { describe, expect, it } from "vitest";
import {
  createMigrator,
  DuplicateMigrationError,
  MigrationCycleError,
  InvalidVersionError,
} from "../src/index.js";

describe("migration registry", () => {
  it("registers sequential migrations", () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({
      from: 1,
      to: 2,
      migrate: (data: { value: number }) => ({ value: data.value + 1 }),
    });
    expect(migrator.inspect({
      version: 1,
      data: { value: 1 },
    }).migrationPathAvailable).toBe(true);
  });

  it("rejects duplicate registrations", () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({ from: 1, to: 2, migrate: (data: { value: number }) => data });
    expect(() => migrator.register({
      from: 1,
      to: 2,
      migrate: (data: { value: number }) => data,
    })).toThrow(DuplicateMigrationError);
  });

  it("rejects non-adjacent transitions and cycles", () => {
    const migrator = createMigrator({ currentVersion: 3 });
    expect(() => migrator.register({
      from: 1,
      to: 3,
      migrate: (data: { value: number }) => data,
    })).toThrow(MigrationCycleError);
  });

  it("rejects invalid current versions", () => {
    expect(() => createMigrator({ currentVersion: -1 })).toThrow(InvalidVersionError);
  });

  it("supports multiple independent migrator instances", () => {
    const first = createMigrator({ currentVersion: 2 });
    const second = createMigrator({ currentVersion: 3 });
    expect(first.inspect({ version: 1, data: {} }).sourceVersion).toBe(1);
    expect(second.inspect({ version: 2, data: {} }).targetVersion).toBe(3);
  });
});
