import type { JsonValue, VersionedPayload } from "../types/index.js";
import { SerializationError } from "../errors/serialization-error.js";
import { assertJsonValue } from "../validation/payload-validator.js";
import { assertPositiveVersion } from "../core/version-resolver.js";

export function serialize(
  payload: VersionedPayload,
  options: { maxDepth?: number } = {},
): string {
  try {
    assertPositiveVersion(payload?.version, "Payload version");
    assertJsonValue(payload?.data, { maxDepth: options.maxDepth ?? 100 });
    return JSON.stringify({ version: payload.version, data: payload.data });
  } catch (error) {
    if (error instanceof SerializationError) throw error;
    throw new SerializationError("Unable to serialize versioned payload.", { cause: error });
  }
}
