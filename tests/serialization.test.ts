import { describe, expect, it } from "vitest";
import {
  createVersionedPayload,
  deserialize,
  serialize,
  SerializationError,
} from "../src/index.js";

describe("serialization", () => {
  it("rejects malformed JSON", () => {
    expect(() => deserialize("{bad json")).toThrow(SerializationError);
  });

  it("rejects invalid deserialized versions", () => {
    expect(() => deserialize("{\"version\":0,\"data\":{}}")).toThrow(SerializationError);
  });

  it("rejects malformed payload shapes", () => {
    expect(() => deserialize("{\"version\":1}")).toThrow(SerializationError);
  });

  it("round trips nested JSON payloads", () => {
    const payload = createVersionedPayload({
      version: 4,
      data: { items: [{ id: "a" }, null], enabled: true },
    });
    expect(deserialize(serialize(payload))).toEqual(payload);
  });

  it("rejects prototype keys", () => {
    expect(() => deserialize("{\"version\":1,\"data\":{\"__proto__\":{\"polluted\":true}}}"))
      .toThrow(SerializationError);
  });
});
