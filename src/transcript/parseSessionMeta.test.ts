import { describe, it, expect } from "vitest";
import { parseSessionMeta } from "./parseSessionMeta";

/** Build a .jsonl transcript body from a sequence of append-log operations. */
function jsonl(...ops: unknown[]): string {
  return ops.map((op) => JSON.stringify(op)).join("\n");
}

describe("parseSessionMeta", () => {
  it("returns version, sessionId, title, and turn count without mapping turns", () => {
    const raw = jsonl({
      kind: 0,
      v: {
        version: 3,
        sessionId: "s1",
        customTitle: "My chat",
        requests: [
          { requestId: "r1", message: { text: "hi" } },
          { requestId: "r2", message: { text: "there" } },
        ],
      },
    });

    const meta = parseSessionMeta(raw);

    expect(meta.version).toBe(3);
    expect(meta.sessionId).toBe("s1");
    expect(meta.title).toBe("My chat");
    expect(meta.turnCount).toBe(2);
  });

  it("counts appended turns from the append-log", () => {
    const raw = jsonl(
      { kind: 0, v: { requests: [{ requestId: "r1", message: { text: "first" } }] } },
      { kind: 2, k: ["requests"], v: [{ requestId: "r2", message: { text: "second" } }] },
    );

    expect(parseSessionMeta(raw).turnCount).toBe(2);
  });

  it("reports zero turns for an empty session", () => {
    const raw = jsonl({ kind: 0, v: { version: 3, sessionId: "empty", requests: [] } });
    expect(parseSessionMeta(raw).turnCount).toBe(0);
  });
});
