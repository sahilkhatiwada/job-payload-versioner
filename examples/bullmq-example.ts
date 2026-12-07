import { createMigrator, deserialize } from "@lognix/job-payload-versioner";

const migrator = createMigrator({ currentVersion: 2 });
migrator.register({
  from: 1,
  to: 2,
  migrate: (data: { userId: string }) => ({ customerId: data.userId }),
});

export async function processBullMQJob(jobData: unknown) {
  if (typeof jobData !== "string") {
    throw new Error("Configure BullMQ jobs to store serialized Lognix payload strings.");
  }
  const payload = deserialize(jobData);
  const result = await migrator.migrate(payload);
  return result.payload.data;
}
