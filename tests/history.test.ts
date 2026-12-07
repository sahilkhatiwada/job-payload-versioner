import { describe, expect, it } from "vitest";
import { createMigrator, createVersionedPayload } from "../src/index.js";

describe("migration history", () => {
  it("records deterministic migration transitions", async () => {
    const migrator = createMigrator({ currentVersion: 3 });
    migrator.register({ from: 1, to: 2, migrate: (data: { value: number }) => data });
    migrator.register({ from: 2, to: 3, migrate: (data: { value: number }) => data });
    const result = await migrator.migrate(createVersionedPayload({ version: 1, data: { value: 1 } }));
    expect(result.history.originalVersion).toBe(1);
    expect(result.history.currentVersion).toBe(3);
    expect(result.history.status).toBe("migrated");
    expect(result.history.appliedMigrations.map(({ from, to }) => ({ from, to })))
      .toEqual([{ from: 1, to: 2 }, { from: 2, to: 3 }]);
  });

  it("supports already-current payload history", async () => {
    const migrator = createMigrator({ currentVersion: 2 });
    const result = await migrator.migrate(createVersionedPayload({ version: 2, data: { value: 1 } }));
    expect(result.history.status).toBe("already-current");
    expect(result.history.appliedMigrations).toEqual([]);
  });

  it("can collect no history", async () => {
    const migrator = createMigrator({ currentVersion: 2, collectHistory: false });
    migrator.register({ from: 1, to: 2, migrate: (data: { value: number }) => data });
    const result = await migrator.migrate(createVersionedPayload({ version: 1, data: { value: 1 } }));
    expect(result.history.appliedMigrations).toEqual([]);
  });
});
