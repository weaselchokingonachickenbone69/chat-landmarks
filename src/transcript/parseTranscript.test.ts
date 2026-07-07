import { describe, it, expect } from "vitest";
import { parseTranscript } from "./parseTranscript";

/** Build a .jsonl transcript body from a sequence of append-log operations. */
function jsonl(...ops: unknown[]): string {
  return ops.map((op) => JSON.stringify(op)).join("\n");
}

describe("parseTranscript", () => {
  it("reconstructs a single turn's prompt from the snapshot", () => {
    const raw = jsonl({
      kind: 0,
      v: {
        version: 3,
        sessionId: "s1",
        requests: [{ requestId: "r1", message: { text: "hello world" } }],
      },
    });

    const session = parseTranscript(raw);

    expect(session.turns).toHaveLength(1);
    expect(session.turns[0]?.prompt).toBe("hello world");
  });

  it("anchors each turn to its stable requestId, not its array index", () => {
    const raw = jsonl({
      kind: 0,
      v: {
        requests: [
          { requestId: "req-abc", message: { text: "first" } },
          { requestId: "req-xyz", message: { text: "second" } },
        ],
      },
    });

    const session = parseTranscript(raw);

    expect(session.turns.map((t) => t.id)).toEqual(["req-abc", "req-xyz"]);
  });

  it("adds a new turn when a kind:2 op appends to requests", () => {
    const raw = jsonl(
      { kind: 0, v: { requests: [{ requestId: "r1", message: { text: "first" } }] } },
      { kind: 2, k: ["requests"], v: [{ requestId: "r2", message: { text: "second" } }] },
    );

    const session = parseTranscript(raw);

    expect(session.turns.map((t) => t.id)).toEqual(["r1", "r2"]);
    expect(session.turns.map((t) => t.prompt)).toEqual(["first", "second"]);
  });

  it("applies a kind:1 set that fills in a turn's prompt after the snapshot", () => {
    const raw = jsonl(
      { kind: 0, v: { requests: [{ requestId: "r1", message: { text: "" } }] } },
      { kind: 1, k: ["requests", 0, "message"], v: { text: "the real prompt" } },
    );

    const session = parseTranscript(raw);

    expect(session.turns[0]?.prompt).toBe("the real prompt");
  });

  it("places kind:2 elements at an explicit index instead of appending", () => {
    const raw = jsonl(
      { kind: 0, v: { requests: [{ requestId: "placeholder", message: { text: "" } }] } },
      { kind: 2, k: ["requests"], i: 0, v: [{ requestId: "r1", message: { text: "final" } }] },
    );

    const session = parseTranscript(raw);

    expect(session.turns).toHaveLength(1);
    expect(session.turns[0]?.id).toBe("r1");
    expect(session.turns[0]?.prompt).toBe("final");
  });

  it("tolerates a truncated final line and still parses prior turns", () => {
    const snapshot = JSON.stringify({
      kind: 0,
      v: { requests: [{ requestId: "r1", message: { text: "survives" } }] },
    });
    const truncated = '{"kind":2,"k":["requests"],"v":[{"requestId":"r2","mess';
    const raw = `${snapshot}\n${truncated}`;

    const session = parseTranscript(raw);

    expect(session.turns.map((t) => t.id)).toEqual(["r1"]);
    expect(session.turns[0]?.prompt).toBe("survives");
  });

  it("returns no turns (and does not crash) for an empty session", () => {
    const raw = jsonl({ kind: 0, v: { version: 3, sessionId: "s1", requests: [] } });

    const session = parseTranscript(raw);

    expect(session.turns).toEqual([]);
  });

  it("returns an empty session (does not crash) when there is no snapshot at all", () => {
    const session = parseTranscript("");

    expect(session.turns).toEqual([]);
  });

  it("surfaces the session version and id from the snapshot", () => {
    const raw = jsonl({
      kind: 0,
      v: { version: 3, sessionId: "sess-42", requests: [] },
    });

    const session = parseTranscript(raw);

    expect(session.version).toBe(3);
    expect(session.sessionId).toBe("sess-42");
  });

  it("surfaces the session's custom title, or empty string when absent", () => {
    const titled = parseTranscript(
      jsonl({ kind: 0, v: { version: 3, sessionId: "s1", customTitle: "Missing chat history", requests: [] } }),
    );
    expect(titled.title).toBe("Missing chat history");

    const untitled = parseTranscript(
      jsonl({ kind: 0, v: { version: 3, sessionId: "s2", requests: [] } }),
    );
    expect(untitled.title).toBe("");
  });

  it("surfaces per-turn metadata: timestamp, model, and mode", () => {
    const raw = jsonl({
      kind: 0,
      v: {
        version: 3,
        sessionId: "s1",
        requests: [
          {
            requestId: "r1",
            message: { text: "hi" },
            timestamp: 1717000000000,
            modelId: "copilot/claude-opus-4.8",
            modeInfo: { modeKind: "agent" },
          },
        ],
      },
    });

    const turn = parseTranscript(raw).turns[0]!;

    expect(turn.timestamp).toBe(1717000000000);
    expect(turn.modelId).toBe("copilot/claude-opus-4.8");
    expect(turn.mode).toBe("agent");
  });

  it("marks a turn complete once its request carries a result, and generating (incomplete) until then", () => {
    const generating = parseTranscript(
      jsonl({ kind: 0, v: { requests: [{ requestId: "r1", message: { text: "go" } }] } }),
    );
    expect(generating.turns[0]?.complete).toBe(false);

    const finished = parseTranscript(
      jsonl(
        { kind: 0, v: { requests: [{ requestId: "r1", message: { text: "go" } }] } },
        { kind: 1, k: ["requests", 0, "result"], v: { timings: { totalElapsed: 1200 } } },
      ),
    );
    expect(finished.turns[0]?.complete).toBe(true);
  });
});
