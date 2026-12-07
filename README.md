# Lognix Job Payload Versioner

**Evolve your jobs. Never break your queue.**

`@lognix/job-payload-versioner` is a framework-independent TypeScript library that migrates historical background job payloads from older versions to a current compatible structure. It works with BullMQ, RabbitMQ, custom Redis queues, or in-process workers without becoming a queue system.

## The problem

A payload deployed as version 1 may no longer match the worker deployed as version 3. Replaying old jobs should not produce partial writes or silent field loss. This package creates a versioned payload format, resolves explicit adjacent migrations, validates each step, and returns deterministic migration history.

## Installation

Requirements: Node.js 20 or newer.

```bash
npm install @lognix/job-payload-versioner
```

## Quick start

```ts
import {
  createMigrator,
  createVersionedPayload,
} from "@lognix/job-payload-versioner";

type V1 = { userId: string; amount: number };
type V2 = { customerId: string; amount: number; currency: string };

const migrator = createMigrator({ currentVersion: 2 });

migrator.register<V1, V2>({
  from: 1,
  to: 2,
  migrate(data) {
    return {
      customerId: data.userId,
      amount: data.amount,
      currency: "USD",
    };
  },
});

const oldJob = createVersionedPayload<V1>({
  version: 1,
  data: { userId: "user_123", amount: 500 },
});

const result = await migrator.migrate(oldJob);
console.log(result.payload);
```

Only JSON-compatible values are supported: objects, arrays, strings, finite numbers, booleans, and `null`. Circular references, unsafe object keys, unsupported values, and excessive nesting are rejected.

## Versioning model

Every payload has this shape:

```ts
{
  version: number,
  data: JsonValue
}
```

The migrator registers only adjacent positive transitions such as `1 -> 2 -> 3`. Arbitrary skip transitions are not allowed, keeping paths deterministic and preventing cycles.

## Multiple versions

```ts
const migrator = createMigrator({ currentVersion: 3 });

migrator.register({
  from: 1,
  to: 2,
  migrate: (data: { userId: string; amount: number }) => ({
    customerId: data.userId,
    amount: data.amount,
    currency: "USD",
  }),
});

migrator.register({
  from: 2,
  to: 3,
  migrate: (data: { customerId: string; amount: number; currency: string }) => ({
    ...data,
    source: "legacy",
  }),
});
```

## Async migrations

Migrate functions may return a value or promise:

```ts
migrator.register({
  from: 1,
  to: 2,
  async migrate(data: { accountId: string }) {
    const normalized = await normalizeAccountId(data.accountId);
    return { customerId: normalized };
  },
});
```

Migration functions execute developer-provided code. Only register trusted functions; never load them from queue data.

## Runtime validation

TypeScript types do not validate external queue data. Register validators for source or destination versions:

```ts
migrator.registerValidator(2, (data) => {
  const value = data as {
    customerId?: unknown;
    amount?: unknown;
    currency?: unknown;
  };
  return typeof value.customerId === "string"
    && typeof value.amount === "number"
    && typeof value.currency === "string";
});
```

Validators may be synchronous or asynchronous. Every registered destination validator runs after that migration and before the result is returned.

## Inspection

Inspection never executes migration functions:

```ts
const inspection = migrator.inspect(oldJob);

if (!inspection.migrationPathAvailable) {
  console.error(inspection.missingTransitions);
}
```

An empty `requiredTransitions` array means no migration is required.

## Dry run

```ts
const plan = await migrator.dryRun(oldJob);
console.log(plan.plannedTransitions);
```

Dry run is planning-only and does not execute migrations. The warning explains that real migrations may have side effects.

## Target versions

```ts
const result = await migrator.migrate(oldJob, { targetVersion: 2 });
```

The default target is `currentVersion`. Future payload versions and unsupported target versions are rejected. Downgrade migrations are not supported.

## Serialization

```ts
import { serialize, deserialize } from "@lognix/job-payload-versioner";

const json = serialize(oldJob);
const restored = deserialize<typeof oldJob.data>(json);
```

Malformed JSON and invalid payload shapes throw `SerializationError`. JSON serializing `NaN`, `Infinity`, `undefined`, bigint values, functions, symbols, or circular structures is rejected instead of corrupting data silently.

## History

Migration results include:

```ts
{
  originalVersion: 1,
  currentVersion: 3,
  appliedMigrations: [
    { from: 1, to: 2, startedAt: "...", completedAt: "...", durationMs: 0 },
  ],
  status: "migrated"
}
```

History contains no payload data or migration results. Set `collectHistory: false` on the migrator or one migration call to omit transition records.

## Inspection and limits

```ts
const migrator = createMigrator({
  currentVersion: 3,
  maxMigrations: 100,
  maxDepth: 100,
  collectHistory: true,
});
```

## Error handling

Dedicated errors include:

- `InvalidPayloadError`
- `InvalidVersionError`
- `MigrationNotFoundError`
- `MigrationExecutionError`
- `MigrationValidationError`
- `DuplicateMigrationError`
- `MigrationCycleError`
- `UnsupportedVersionError`
- `SerializationError`

Every package error exposes a stable `code`, migration source/target versions where applicable, and `migrationStep` for transition failures.

```ts
import { MigrationNotFoundError } from "@lognix/job-payload-versioner";

try {
  await migrator.migrate(oldJob);
} catch (error) {
  if (error instanceof MigrationNotFoundError) {
    console.error(error.code, error.sourceVersion, error.targetVersion);
  }
  throw error;
}
```

## BullMQ integration

Migrate before passing queue data to the processor:

```ts
import { Worker } from "bullmq";

const worker = new Worker("orders", async (job) => {
  const migrated = await migrator.migrate(job.data);
  await processOrder(migrated.payload.data);
});
```

This example intentionally depends on your own BullMQ installation. BullMQ is not a runtime dependency of this package.

## RabbitMQ integration

Deserialize and migrate a message body before acknowledgement:

```ts
const message = await channel.get("orders");
if (message) {
  const payload = deserialize(message.content.toString("utf8"));
  const migrated = await migrator.migrate(payload);
  await processOrder(migrated.payload.data);
  channel.ack(message);
}
```

Do not acknowledge the message until migration and processing succeed. RabbitMQ is not a runtime dependency.

## Custom queue integration

```ts
async function processStoredPayload(raw: unknown) {
  if (typeof raw !== "string") throw new Error("Stored payload must be JSON.");
  const payload = deserialize(raw);
  const migrated = await migrator.migrate(payload);
  return migrated.payload;
}
```

## Public API

- `createVersionedPayload(options)`
- `createMigrator(options)`
- `migrator.register(definition)`
- `migrator.registerValidator(version, validator)`
- `migrator.inspect(payload)`
- `migrator.migrate(payload, options?)`
- `migrator.dryRun(payload)`
- `serialize(payload)`
- `deserialize(json)`

## Performance

The core has no runtime dependencies. Payload creation clones no data into a separate object; JSON validation traverses each payload and then an independent clone is made only when migration begins. Multi-step migrations clone once at the start and once per migration result. Registry transitions are resolved from an in-memory map. Use the benchmarks in `benchmarks/` for environment-specific measurements.

## Security

- Treat external queue payloads as untrusted input.
- Use runtime validators before processing migrated data.
- Reject prototype-pollution keys and circular objects.
- Limit nesting depth with `maxDepth`.
- Limit migration chain count with `maxMigrations`.
- Never include payload data in application logs or migration errors.
- Migration functions are executable developer code and must not be dynamically loaded from untrusted sources.
- Queue payloads can contain large objects; validate size before deserialization where your infrastructure allows.

## Compatibility

- Node.js 20+
- ESM and CommonJS
- TypeScript declarations
- Queue and framework agnostic

## Limitations

- Migration only moves forward through adjacent versions.
- JSON-compatible payloads do not preserve `undefined`, bigint, `NaN`, `Infinity`, or custom class instances.
- Execution-based preview is not implemented; `dryRun` is planning-only.
- Queue-specific provider packages are not bundled or automatically detected.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
