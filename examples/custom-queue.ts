import { deserialize, serialize, createMigrator, createVersionedPayload } from "@lognix/job-payload-versioner";

const migrator = createMigrator({ currentVersion: 2 });
migrator.register({
  from: 1,
  to: 2,
  migrate: (data: { name: string }) => ({ displayName: data.name }),
});

export function enqueue(rawQueueWrite: (payload: string) => Promise<void>) {
  const payload = createVersionedPayload({ version: 1, data: { name: "Ada" } });
  return rawQueueWrite(serialize(payload));
}

export async function consume(serialized: string) {
  return migrator.migrate(deserialize(serialized));
}
