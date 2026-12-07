import type { JsonValue, VersionedPayload } from "../types/index.js";
import { SerializationError } from "../errors/serialization-error.js";
import { assertJsonValue, deepFreeze } from "../validation/payload-validator.js";
import { assertPositiveVersion } from "../core/version-resolver.js";

export function deserialize<TData extends JsonValue = JsonValue>(
  serialized: string,
  options: { maxDepth?: number } = {},
): VersionedPayload<TData> {
  if (typeof serialized !== "string") {
    throw new SerializationError("Serialized payload must be a string.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch (error) {
    throw new SerializationError("Serialized payload contains invalid JSON.", { cause: error });
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new SerializationError("Serialized payload must decode to an object.");
  }
  const record = parsed as Record<string, unknown>;
  if (!Object.prototype.hasOwnProperty.call(record, "version")) {
    throw new SerializationError("Serialized payload must contain a version.");
  }
  if (!Object.prototype.hasOwnProperty.call(record, "data")) {
    throw new SerializationError("Serialized payload must contain data.");
  }
  try {
    assertPositiveVersion(record.version, "Payload version");
    assertJsonValue(record.data, { maxDepth: options.maxDepth ?? 100 });
  } catch (error) {
    throw new SerializationError("Deserialized payload is invalid.", { cause: error });
  }
  return deepFreeze({
    version: record.version,
    data: record.data as TData,
  });
}
