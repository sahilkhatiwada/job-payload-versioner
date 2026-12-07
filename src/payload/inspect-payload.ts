import type { JsonValue, MigrationInspection, VersionedPayload } from "../types/index.js";
import { InvalidPayloadError } from "../errors/migration-error.js";
import { assertPositiveVersion } from "../core/version-resolver.js";

export function inspectPayload(payload: unknown): { sourceVersion: number; data: JsonValue } {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new InvalidPayloadError("Payload must be an object.");
  }
  const record = payload as Record<string, unknown>;
  if (!Object.prototype.hasOwnProperty.call(record, "version")) {
    throw new InvalidPayloadError("Payload must contain a version.");
  }
  if (!Object.prototype.hasOwnProperty.call(record, "data")) {
    throw new InvalidPayloadError("Payload must contain data.");
  }
  assertPositiveVersion(record.version, "Payload version");
  return {
    sourceVersion: record.version,
    data: record.data as JsonValue,
  };
}

export function inspectPayloadShape<TData extends JsonValue>(
  payload: VersionedPayload<TData>,
): { sourceVersion: number; data: TData } {
  return inspectPayload(payload) as { sourceVersion: number; data: TData };
}
