import { createMigrator, createVersionedPayload } from "@lognix/job-payload-versioner";

const migrator = createMigrator({ currentVersion: 2 });
migrator.register({
  from: 1,
  to: 2,
  migrate: (data: { userId: string; amount: number }) => ({
    customerId: data.userId,
    amount: data.amount,
    currency: "USD",
  }),
});

const oldJob = createVersionedPayload({
  version: 1,
  data: { userId: "user_123", amount: 500 },
});

const result = await migrator.migrate(oldJob);
console.log(result.payload);
