import { createMigrator, createVersionedPayload } from "@lognix/job-payload-versioner";

const migrator = createMigrator({ currentVersion: 2 });
migrator.register({
  from: 1,
  to: 2,
  async migrate(data: { externalId: string }) {
    await Promise.resolve();
    return { accountId: data.externalId };
  },
});

const payload = createVersionedPayload({
  version: 1,
  data: { externalId: "ext_123" },
});
console.log(await migrator.migrate(payload));
