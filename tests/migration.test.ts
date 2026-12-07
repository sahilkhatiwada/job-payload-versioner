import { describe, expect, it } from "vitest";
import {
  createMigrator,
  createVersionedPayload,
  MigrationExecutionError,
  MigrationNotFoundError,
  UnsupportedVersionError,
} from "../src/index.js";

type V1 = { userId: string; amount: number };
type V2 = { customerId: string; amount: number; currency: string };
type V3 = V2 & { source: string };

describe("automatic migration", () => {
  it("runs sequential synchronous migrations", async () => {
    const migrator = createMigrator({ currentVersion: 3 });
    migrator.register<V1, V2>({
      from: 1,
      to: 2,
      migrate: (data) => ({
        customerId: data.userId,
        amount: data.amount,
        currency: "USD",
      }),
    });
    migrator.register<V2, V3>({
      from: 2,
      to: 3,
      migrate: (data) => ({ ...data, source: "legacy" }),
    });
    const oldJob = createVersionedPayload<V1>({
      version: 1,
      data: { userId: "user_123", amount: 500 },
    });
    const result = await migrator.migrate(oldJob);
    expect(result.payload).toEqual({
      version: 3,
      data: {
        customerId: "user_123",
        amount: 500,
        currency: "USD",
        source: "legacy",
      },
    });
    expect(result.history.appliedMigrations.map(({ from, to }) => [from, to])).toEqual([[1, 2], [2, 3]]);
  });

  it("supports async migrations", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({
      from: 1,
      to: 2,
      migrate: async (data: { value: number }) => ({ value: data.value * 2 }),
    });
    const result = await migrator.migrate(createVersionedPayload({ version: 1, data: { value: 4 } }));
    expect(result.payload.data).toEqual({ value: 8 });
  });

  it("preserves and does not mutate the original input", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({
      from: 1,
      to: 2,
      migrate: (data: { value: number }) => ({ value: data.value + 1 }),
    });
    const original = createVersionedPayload({ version: 1, data: { value: 1 } });
    const copy = structuredClone(original);
    await migrator.migrate(original);
    expect(original).toEqual(copy);
  });

  it("detects missing migration paths", async () => {
    const migrator = createMigrator({ currentVersion: 3 });
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: {} })))
      .rejects.toBeInstanceOf(MigrationNotFoundError);
  });

  it("reports migration execution failures", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({
      from: 1,
      to: 2,
      migrate: () => Promise.reject(new Error("database unavailable")),
    });
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: {} })))
      .rejects.toBeInstanceOf(MigrationExecutionError);
  });

  it("rejects unsupported future payload and target versions", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    await expect(migrator.migrate(createVersionedPayload({ version: 3, data: {} })))
      .rejects.toBeInstanceOf(UnsupportedVersionError);
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: {} }), { targetVersion: 3 }))
      .rejects.toBeInstanceOf(UnsupportedVersionError);
  });

  it("supports partial target versions", async () => {
    const migrator = createMigrator({ currentVersion: 3 });
    migrator.register({ from: 1, to: 2, migrate: (data: { value: number }) => ({ value: data.value + 1 }) });
    const result = await migrator.migrate(
      createVersionedPayload({ version: 1, data: { value: 1 } }),
      { targetVersion: 2 },
    );
    expect(result.payload.version).toBe(2);
  });

  it("rejects downgrade targets", async () => {
    const migrator = createMigrator({ currentVersion: 3 });
    await expect(migrator.migrate(createVersionedPayload({ version: 2, data: {} }), { targetVersion: 1 }))
      .rejects.toBeInstanceOf(UnsupportedVersionError);
  });
});
