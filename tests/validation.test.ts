import { describe, expect, it } from "vitest";
import {
  createMigrator,
  createVersionedPayload,
  MigrationValidationError,
} from "../src/index.js";

describe("runtime validation", () => {
  it("validates source and migrated payloads", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.registerValidator(1, (data) => {
      const value = data as { amount?: unknown };
      return typeof value.amount === "number";
    });
    migrator.registerValidator(2, (data) => {
      const value = data as { amount?: unknown; currency?: unknown };
      return typeof value.amount === "number" && typeof value.currency === "string";
    });
    migrator.register({
      from: 1,
      to: 2,
      migrate: (data: { amount: number }) => ({ amount: data.amount, currency: "USD" }),
    });
    const result = await migrator.migrate(createVersionedPayload({
      version: 1,
      data: { amount: 100 },
    }));
    expect(result.payload.version).toBe(2);
  });

  it("reports source validation failures", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.registerValidator(1, () => false);
    migrator.register({ from: 1, to: 2, migrate: (data: { value: number }) => data });
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: { value: 1 } })))
      .rejects.toBeInstanceOf(MigrationValidationError);
  });

  it("reports migrated payload validation failures", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.registerValidator(2, () => false);
    migrator.register({ from: 1, to: 2, migrate: (data: { value: number }) => data });
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: { value: 1 } })))
      .rejects.toBeInstanceOf(MigrationValidationError);
  });
});
