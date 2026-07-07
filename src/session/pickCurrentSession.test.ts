import { describe, it, expect } from "vitest";
import { pickCurrentSession, orderByRecency, chooseSession } from "./pickCurrentSession";

describe("orderByRecency", () => {
  it("orders candidates newest-first", () => {
    const ordered = orderByRecency([
      { path: "/a.jsonl", modifiedMs: 100 },
      { path: "/b.jsonl", modifiedMs: 300 },
      { path: "/c.jsonl", modifiedMs: 200 },
    ]);

    expect(ordered.map((f) => f.path)).toEqual(["/b.jsonl", "/c.jsonl", "/a.jsonl"]);
  });

  it("keeps ties in their original order (stable)", () => {
    const ordered = orderByRecency([
      { path: "/first.jsonl", modifiedMs: 500 },
      { path: "/second.jsonl", modifiedMs: 500 },
    ]);

    expect(ordered.map((f) => f.path)).toEqual(["/first.jsonl", "/second.jsonl"]);
  });

  it("returns an empty array unchanged", () => {
    expect(orderByRecency([])).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const input = [
      { path: "/a.jsonl", modifiedMs: 1 },
      { path: "/b.jsonl", modifiedMs: 2 },
    ];
    orderByRecency(input);
    expect(input.map((f) => f.path)).toEqual(["/a.jsonl", "/b.jsonl"]);
  });
});

describe("pickCurrentSession", () => {
  it("picks the candidate with the greatest modifiedMs", () => {
    const current = pickCurrentSession([
      { path: "/a.jsonl", modifiedMs: 100 },
      { path: "/b.jsonl", modifiedMs: 300 },
      { path: "/c.jsonl", modifiedMs: 200 },
    ]);

    expect(current).toBe("/b.jsonl");
  });

  it("returns null when there are no candidates", () => {
    expect(pickCurrentSession([])).toBeNull();
  });

  it("resolves ties to the first-encountered candidate (deterministic)", () => {
    const current = pickCurrentSession([
      { path: "/first.jsonl", modifiedMs: 500 },
      { path: "/second.jsonl", modifiedMs: 500 },
    ]);

    expect(current).toBe("/first.jsonl");
  });
});

describe("chooseSession", () => {
  it("auto-follows the most-recent session that has turns when no pin is set", () => {
    const choice = chooseSession([
      { sessionId: "old", modifiedMs: 100, hasTurns: true },
      { sessionId: "new", modifiedMs: 300, hasTurns: true },
      { sessionId: "empty", modifiedMs: 400, hasTurns: false },
    ]);
    expect(choice).toEqual({ sessionId: "new", mode: "auto" });
  });

  it("honors a valid pin even when it is not the most recent session", () => {
    const choice = chooseSession(
      [
        { sessionId: "pinned-one", modifiedMs: 100, hasTurns: true },
        { sessionId: "newer", modifiedMs: 900, hasTurns: true },
      ],
      { pinnedSessionId: "pinned-one" },
    );
    expect(choice).toEqual({ sessionId: "pinned-one", mode: "pinned" });
  });

  it("falls back to auto-follow when the pinned session no longer exists", () => {
    const choice = chooseSession(
      [{ sessionId: "current", modifiedMs: 500, hasTurns: true }],
      { pinnedSessionId: "gone" },
    );
    expect(choice).toEqual({ sessionId: "current", mode: "auto" });
  });

  it("falls back to auto-follow when the pinned session has no turns", () => {
    const choice = chooseSession(
      [
        { sessionId: "pinned-empty", modifiedMs: 900, hasTurns: false },
        { sessionId: "has-content", modifiedMs: 100, hasTurns: true },
      ],
      { pinnedSessionId: "pinned-empty" },
    );
    expect(choice).toEqual({ sessionId: "has-content", mode: "auto" });
  });

  it("returns a null sessionId when there are no candidates", () => {
    expect(chooseSession([])).toEqual({ sessionId: null, mode: "auto" });
  });
});
