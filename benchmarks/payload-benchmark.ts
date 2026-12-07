import { performance } from "node:perf_hooks";
import {
  createMigrator,
  createVersionedPayload,
  serialize,
  deserialize,
} from "@lognix/job-payload-versioner";

function measure(name: string, iterations: number, operation: () => unknown | Promise<unknown>) {
  return async () => {
    const started = performance.now();
    for (let index = 0; index < iterations; index += 1) await operation();
    const elapsed = performance.now() - started;
    console.log(`${name}: ${elapsed.toFixed(2)} ms / ${iterations} operations (${(elapsed / iterations).toFixed(4)} ms/op)`);
  };
}

const migrator = createMigrator({ currentVersion: 2 });
migrator.register({
  from: 1,
  to: 2,
  migrate: (data: { value: number; items: { id: number }[] }) => ({
    value: data.value,
    items: data.items,
  }),
});
const payload = createVersionedPayload({
  version: 1,
  data: {
    value: 1,
    items: Array.from({ length: 1_000 }, (_, id) => ({ id })),
  },
});

await measure("payload creation", 10_000, () => createVersionedPayload({
  version: 1,
  data: { value: 1 },
}))();
await measure("payload inspection", 10_000, () => migrator.inspect(payload))();
await measure("single-step migration", 2_000, () => migrator.migrate(payload))();
await measure("serialization", 5_000, () => serialize(payload))();
await measure("deserialization", 5_000, () => deserialize(serialize(payload)))();
