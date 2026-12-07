import type { JsonValue, VersionedPayload } from "../types/index.js";
import { assertJsonValue, deepFreeze } from "../validation/payload-validator.js";
import { assertPositiveVersion } from "../core/version-resolver.js";

export function createVersionedPayload<TData extends JsonValue>(options: {
  readonly version: number;
  readonly data: TData;
  readonly maxDepth?: number;
}): VersionedPayload<TData> {
  assertPositiveVersion(options.version);
  assertJsonValue(options.data, { maxDepth: options.maxDepth ?? 100 });
  const payload: VersionedPayload<TData> = {
    version: options.version,
    data: deepFreeze(options.data),
  };
  return deepFreeze(payload);
}
