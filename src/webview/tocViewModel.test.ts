import { describe, it, expect } from "vitest";
import { buildTocModel } from "./tocViewModel";
import type { Session } from "../transcript/types";
import type { Bookmark } from "../bookmarks/BookmarkStore";

function turn(id: string, prompt: string): Session["turns"][number] {
  return { id, prompt, answer: [], filesChanged: [], timestamp: 0, modelId: "", mode: "", followUpIds: [] };
}

function session(...ids: [string, string][]): Session {
  return { version: 3, sessionId: "s1", title: "T", turns: ids.map(([id, p]) => turn(id, p)) };
}

function bookmark(startId: string, endId: string, description: string | null = null): Bookmark {
  return { sessionId: "s1", startRequestId: startId, endRequestId: endId, description, createdAt: "" };
}

describe("buildTocModel", () => {
  it("returns one all-turns row per turn, in order, numbered from 1", () => {
    const model = buildTocModel(session(["r1", "first"], ["r2", "second"]), []);

    expect(model.turns.map((t) => [t.number, t.id, t.promptSnippet])).toEqual([
      [1, "r1", "first"],
      [2, "r2", "second"],
    ]);
  });

  it("adds a single-turn bookmark to the Saved zone and flags its row", () => {
    const model = buildTocModel(session(["r1", "a"], ["r2", "b"]), [bookmark("r2", "r2", "note")]);

    expect(model.saved).toHaveLength(1);
    expect(model.saved[0]).toMatchObject({ label: "note", isGroup: false, memberCount: 1, startId: "r2", endId: "r2" });
    expect(model.turns.find((t) => t.id === "r2")?.bookmarked).toBe(true);
    expect(model.turns.find((t) => t.id === "r1")?.bookmarked).toBe(false);
  });

  it("represents a multi-turn group with a default 'Turns X–Y' label and flags its members", () => {
    const s = session(["r1", "a"], ["r2", "b"], ["r3", "c"], ["r4", "d"]);
    const model = buildTocModel(s, [bookmark("r2", "r4")]);

    expect(model.saved).toHaveLength(1);
    expect(model.saved[0]).toMatchObject({ label: "Turns 2–4", isGroup: true, memberCount: 3 });
    expect(model.turns.filter((t) => t.inGroup).map((t) => t.id)).toEqual(["r2", "r3", "r4"]);
    expect(model.turns.find((t) => t.id === "r1")?.inGroup).toBe(false);
  });

  it("represents overlapping groups (both appear; shared members flagged)", () => {
    const s = session(["r1", "a"], ["r2", "b"], ["r3", "c"], ["r4", "d"]);
    const model = buildTocModel(s, [bookmark("r1", "r3", "X"), bookmark("r2", "r4", "Y")]);

    expect(model.saved.map((e) => e.label)).toEqual(["X", "Y"]);
    expect(model.turns.filter((t) => t.inGroup).map((t) => t.id)).toEqual(["r1", "r2", "r3", "r4"]);
  });

  it("uses the prompt snippet as the label for an unnamed single-turn bookmark", () => {
    const model = buildTocModel(session(["r1", "hello there"]), [bookmark("r1", "r1")]);

    expect(model.saved[0]).toMatchObject({ label: "hello there", isGroup: false });
  });

  it("flags rows whose turn changed code via changedCodeTurnIds", () => {
    const s = session(["r1", "a"], ["r2", "b"]);
    const model = buildTocModel(s, [], { changedCodeTurnIds: new Set(["r2"]) });

    expect(model.turns.find((t) => t.id === "r1")?.changedCode).toBe(false);
    expect(model.turns.find((t) => t.id === "r2")?.changedCode).toBe(true);
  });

  it("skips a bookmark whose span is not present in this session", () => {
    const model = buildTocModel(session(["r1", "a"]), [bookmark("zzz", "zzz", "orphan")]);

    expect(model.saved).toEqual([]);
  });

  it("returns an empty model for an empty session", () => {
    const model = buildTocModel(session(), []);

    expect(model).toEqual({ saved: [], turns: [] });
  });
});
