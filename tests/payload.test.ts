import { describe, expect, it } from "vitest";
import {
  createVersionedPayload,
  deserialize,
  InvalidPayloadError,
  InvalidVersionError,
  serialize,
} from "../src/index.js";

describe("versioned payload", () => {
  it("creates and freezes an immutable JSON payload", () => {
    const payload = createVersionedPayload({
      version: 1,
      data: { userId: "user_123", amount: 500 },
    });
    expect(payload).toEqual({ version: 1, data: { userId: "user_123", amount: 500 } });
    expect(Object.isFrozen(payload)).toBe(true);
    expect(Object.isFrozen(payload.data)).toBe(true);
  });

  it("rejects invalid versions", () => {
    expect(() => createVersionedPayload({ version: 0, data: {} })).toThrow(InvalidVersionError);
    expect(() => createVersionedPayload({ version: 1.5, data: {} })).toThrow(InvalidVersionError);
  });

  it("rejects unsupported JSON values", () => {
    expect(() => createVersionedPayload({
      version: 1,
      data: { unsupported: undefined } as unknown as { [key: string]: never },
    })).toThrow(InvalidPayloadError);
  });

  it("serializes and deserializes without data loss", () => {
    const payload = createVersionedPayload({ version: 2, data: { enabled: true, count: 3 } });
    expect(deserialize(serialize(payload))).toEqual(payload);
  });
});
