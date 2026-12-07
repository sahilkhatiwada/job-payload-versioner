import { InvalidVersionError } from "../errors/migration-error.js";

export function assertPositiveVersion(value: unknown, label = "Version"): asserts value is number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new InvalidVersionError(`${label} must be a positive safe integer.`);
  }
}
