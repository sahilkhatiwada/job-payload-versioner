import { LognixError } from "./base-error.js";

export class SerializationError extends LognixError {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super("SERIALIZATION_FAILED", message, options);
    this.name = "SerializationError";
  }
}
