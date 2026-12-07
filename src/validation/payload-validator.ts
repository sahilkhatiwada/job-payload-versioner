import type { JsonValue } from "../types/index.js";
import { InvalidPayloadError } from "../errors/migration-error.js";

const dangerousKeys = new Set(["__proto__", "prototype", "constructor"]);

export function assertJsonValue(
  value: unknown,
  options: { maxDepth?: number; maxItems?: number } = {},
  depth = 0,
  seen = new WeakSet<object>(),
): asserts value is JsonValue {
  const maxDepth = options.maxDepth ?? 100;
  const maxItems = options.maxItems ?? 100_000;
  if (depth > maxDepth) {
    throw new InvalidPayloadError(`Payload exceeds the maximum nesting depth of ${maxDepth}.`);
  }
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new InvalidPayloadError("Payload numbers must be finite.");
    return;
  }
  if (typeof value !== "object") {
    throw new InvalidPayloadError(`Payload contains unsupported type "${typeof value}".`);
  }
  if (seen.has(value)) throw new InvalidPayloadError("Circular references are not allowed in payloads.");
  seen.add(value);

  if (Array.isArray(value)) {
    if (value.length > maxItems) throw new InvalidPayloadError(`Payload arrays cannot exceed ${maxItems} items.`);
    for (const item of value) assertJsonValue(item, options, depth + 1, seen);
    return;
  }
  const keys = Object.keys(value);
  if (keys.length > maxItems) throw new InvalidPayloadError(`Payload objects cannot exceed ${maxItems} properties.`);
  for (const key of keys) {
    if (dangerousKeys.has(key)) throw new InvalidPayloadError(`Unsafe payload property "${key}" is not allowed.`);
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable) continue;
    assertJsonValue((value as Record<string, unknown>)[key], options, depth + 1, seen);
  }
}

export function cloneJsonValue<T extends JsonValue>(
  value: T,
  maxDepth = 100,
): T {
  assertJsonValue(value, { maxDepth });
  return JSON.parse(JSON.stringify(value)) as T;
}

export function deepFreeze<T>(value: T): T {
  if (typeof value !== "object" || value === null) return value;
  if (Object.isFrozen(value)) return value;
  Reflect.ownKeys(value).forEach((key) => {
    if (typeof key === "string" && dangerousKeys.has(key)) {
      throw new InvalidPayloadError(`Unsafe payload property "${key}" is not allowed.`);
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor && "value" in descriptor && typeof descriptor.value === "object" && descriptor.value !== null) {
      deepFreeze(descriptor.value);
    }
  });
  return Object.freeze(value);
}
