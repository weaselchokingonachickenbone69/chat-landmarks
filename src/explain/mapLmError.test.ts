import { describe, it, expect } from "vitest";
import { mapLmError } from "./mapLmError";

describe("mapLmError", () => {
  it("maps a NoPermissions error to an unavailable state without retry", () => {
    const state = mapLmError({ code: "NoPermissions" });

    expect(state.kind).toBe("unavailable");
    expect(state.canRetry).toBe(false);
    expect(state.message).toMatch(/Copilot/i);
  });

  it("maps a Blocked error to a retryable blocked state", () => {
    const state = mapLmError({ code: "Blocked" });
    expect(state.kind).toBe("blocked");
    expect(state.canRetry).toBe(true);
  });

  it("maps a user cancellation to a stopped state that keeps the partial output", () => {
    const state = mapLmError({ cancelled: true });
    expect(state.kind).toBe("stopped");
    expect(state.canRetry).toBe(false);
  });

  it("maps a NotFound error to an unavailable state without retry", () => {
    const state = mapLmError({ code: "NotFound" });
    expect(state.kind).toBe("unavailable");
    expect(state.canRetry).toBe(false);
  });

  it("maps an unknown error to a retryable generic state", () => {
    const state = mapLmError({ code: "Unknown", message: "boom" });
    expect(state.kind).toBe("generic");
    expect(state.canRetry).toBe(true);
  });
});
