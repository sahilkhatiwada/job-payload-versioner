import { describe, expect, it } from "vitest";
import {
  createMigrator,
  createVersionedPayload,
  InvalidPayloadError,
  MigrationNotFoundError,
} from "../src/index.js";

describe("edge cases", () => {
  it("inspects without executing migrations", () => {
    const migrator = createMigrator({ currentVersion: 2 });
    let executed = false;
    migrator.register({
      from: 1,
      to: 2,
      migrate: (data: { value: number }) => {
        executed = true;
        return data;
      },
    });
    const inspection = migrator.inspect(createVersionedPayload({ version: 1, data: { value: 1 } }));
    expect(inspection.requiredTransitions).toEqual([[1, 2]]);
    expect(inspection.missingTransitions).toEqual([]);
    expect(executed).toBe(false);
  });

  it("dry runs without executing migrations", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    let executed = false;
    migrator.register({
      from: 1,
      to: 2,
      migrate: (data: { value: number }) => {
        executed = true;
        return data;
      },
    });
    const result = await migrator.dryRun(createVersionedPayload({ version: 1, data: { value: 1 } }));
    expect(result.plannedTransitions).toEqual([[1, 2]]);
    expect(executed).toBe(false);
  });

  it("rejects circular payloads", () => {
    const circular: { self?: unknown } = {};
    circular.self = circular;
    expect(() => createVersionedPayload({
      version: 1,
      data: circular as unknown as { [key: string]: never },
    })).toThrow(InvalidPayloadError);
  });

  it("rejects deeply nested payloads", () => {
    let data: unknown = "leaf";
    for (let index = 0; index < 110; index += 1) data = { child: data };
    expect(() => createVersionedPayload({
      version: 1,
      data: data as { [key: string]: never },
      maxDepth: 20,
    })).toThrow(InvalidPayloadError);
  });

  it("handles concurrent independent migrations", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({
      from: 1,
      to: 2,
      migrate: async (data: { value: number }) => ({ value: data.value + 1 }),
    });
    const results = await Promise.all(
      Array.from({ length: 25 }, (_, value) =>
        migrator.migrate(createVersionedPayload({ version: 1, data: { value } })),
      ),
    );
    expect(results).toHaveLength(25);
    expect(results[24]?.payload.data).toEqual({ value: 25 });
  });

  it("reports missing transitions from inspection", () => {
    const migrator = createMigrator({ currentVersion: 3 });
    const inspection = migrator.inspect(createVersionedPayload({ version: 1, data: {} }));
    expect(inspection.migrationPathAvailable).toBe(false);
    expect(inspection.missingTransitions).toEqual([[1, 2], [2, 3]]);
  });

  it("rejects unexpected primitive migration return values", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    migrator.register({
      from: 1,
      to: 2,
      migrate: () => undefined as unknown as { value: number },
    });
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: {} })))
      .rejects.toBeTruthy();
  });

  it("handles empty registries safely", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    await expect(migrator.migrate(createVersionedPayload({ version: 1, data: {} })))
      .rejects.toBeInstanceOf(MigrationNotFoundError);
  });
});
