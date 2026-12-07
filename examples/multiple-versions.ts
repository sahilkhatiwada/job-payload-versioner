import { createMigrator, createVersionedPayload } from "@lognix/job-payload-versioner";

const migrator = createMigrator({ currentVersion: 3 });
migrator.register({
  from: 1,
  to: 2,
  migrate: (data: { userId: string }) => ({ customerId: data.userId }),
});
migrator.register({
  from: 2,
  to: 3,
  migrate: (data: { customerId: string }) => ({ ...data, source: "legacy" }),
});

const payload = createVersionedPayload({
  version: 1,
  data: { userId: "user_123" },
});
console.log(await migrator.migrate(payload));
