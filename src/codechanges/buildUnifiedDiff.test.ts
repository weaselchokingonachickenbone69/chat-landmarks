import { describe, it, expect } from "vitest";
import { buildUnifiedDiff } from "./buildUnifiedDiff";

describe("buildUnifiedDiff", () => {
  it("marks a changed line as one removal and one addition, keeping surrounding context", () => {
    const model = buildUnifiedDiff("a\nb\nc\n", "a\nB\nc\n");
    expect(model.adds).toBe(1);
    expect(model.dels).toBe(1);
    const flat = model.hunks.flatMap((h) => h.lines);
    expect(flat).toEqual([
      { type: "context", text: "a" },
      { type: "del", text: "b" },
      { type: "add", text: "B" },
      { type: "context", text: "c" },
    ]);
  });

  it("treats a created file (empty before) as all additions", () => {
    const model = buildUnifiedDiff("", "line1\nline2\n", "created");
    expect(model.kind).toBe("created");
    expect(model.dels).toBe(0);
    expect(model.adds).toBe(2);
    expect(model.hunks.flatMap((h) => h.lines).every((l) => l.type === "add")).toBe(true);
  });

  it("treats a deleted file (empty after) as all removals", () => {
    const model = buildUnifiedDiff("line1\nline2\n", "", "deleted");
    expect(model.kind).toBe("deleted");
    expect(model.adds).toBe(0);
    expect(model.dels).toBe(2);
    expect(model.hunks.flatMap((h) => h.lines).every((l) => l.type === "del")).toBe(true);
  });

  it("produces no hunks and zero counts when before and after are identical", () => {
    const model = buildUnifiedDiff("same\ncontent\n", "same\ncontent\n");
    expect(model.adds).toBe(0);
    expect(model.dels).toBe(0);
    expect(model.hunks).toEqual([]);
  });

  it("splits changes separated by a large unchanged gap into separate hunks", () => {
    const before = ["A", "1", "2", "3", "4", "5", "6", "7", "8", "B"].join("\n") + "\n";
    const after = ["A2", "1", "2", "3", "4", "5", "6", "7", "8", "B2"].join("\n") + "\n";
    const model = buildUnifiedDiff(before, after, "modified", { contextLines: 1 });
    expect(model.hunks.length).toBe(2);
    // No hunk should contain the far-apart unchanged middle lines like "4".
    expect(model.hunks.flatMap((h) => h.lines).some((l) => l.text === "4")).toBe(false);
  });

  it("caps the rendered hunks for a huge diff but keeps exact stats (truncated)", () => {
    const before = Array.from({ length: 100 }, (_, i) => `old ${i}`).join("\n") + "\n";
    const after = Array.from({ length: 100 }, (_, i) => `new ${i}`).join("\n") + "\n";
    const model = buildUnifiedDiff(before, after, "modified", { maxLines: 10 });
    expect(model.truncated).toBe(true);
    expect(model.hunks.flatMap((h) => h.lines).length).toBeLessThanOrEqual(10);
    // Stats reflect the true totals, not the capped render.
    expect(model.adds).toBe(100);
    expect(model.dels).toBe(100);
  });

  it("omits the body for a binary file", () => {
    const model = buildUnifiedDiff("\u0000\u0001", "\u0000\u0002", "binary");
    expect(model.omitted).toBe("binary");
    expect(model.hunks).toEqual([]);
  });
});

