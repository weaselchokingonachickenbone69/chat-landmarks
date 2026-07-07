import { describe, it, expect } from "vitest";
import { applyEdits } from "./applyEdits";
import type { EditOperation } from "./types";

/** Build a single edit operation at an optional epoch. */
function op(
  edits: { startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number; text: string }[],
  epoch = 0,
): EditOperation {
  return {
    epoch,
    edits: edits.map((e) => ({
      range: {
        startLineNumber: e.startLineNumber,
        startColumn: e.startColumn,
        endLineNumber: e.endLineNumber,
        endColumn: e.endColumn,
      },
      text: e.text,
    })),
  };
}

describe("applyEdits", () => {
  it("replaces a span on a single line", () => {
    const before = "const a = 1;\n";
    const after = applyEdits(before, [
      op([{ startLineNumber: 1, startColumn: 7, endLineNumber: 1, endColumn: 8, text: "b" }]),
    ]);
    expect(after).toBe("const b = 1;\n");
  });

  it("inserts text at a caret (zero-width range)", () => {
    const before = "ab\n";
    const after = applyEdits(before, [
      op([{ startLineNumber: 1, startColumn: 2, endLineNumber: 1, endColumn: 2, text: "X" }]),
    ]);
    expect(after).toBe("aXb\n");
  });

  it("applies multiple edits in one operation right-to-left so earlier offsets stay valid", () => {
    const before = "one two three\n";
    // Two non-overlapping replacements in the same op; naive left-to-right would corrupt offsets.
    const after = applyEdits(before, [
      op([
        { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 4, text: "1" }, // "one" -> "1"
        { startLineNumber: 1, startColumn: 9, endLineNumber: 1, endColumn: 14, text: "3" }, // "three" -> "3"
      ]),
    ]);
    expect(after).toBe("1 two 3\n");
  });

  it("applies operations in ascending epoch order, each on the prior result", () => {
    const before = "x\n";
    // Provide epochs out of order; result must reflect epoch 1 then epoch 2.
    const after = applyEdits(before, [
      op([{ startLineNumber: 1, startColumn: 2, endLineNumber: 1, endColumn: 2, text: "y" }], 2),
      op([{ startLineNumber: 1, startColumn: 2, endLineNumber: 1, endColumn: 2, text: "z" }], 1),
    ]);
    // epoch 1 inserts "z" after x -> "xz"; epoch 2 inserts "y" at col 2 -> "xyz"
    expect(after).toBe("xyz\n");
  });

  it("appends when the edit targets a line one past the end of the document", () => {
    const before = "line1\n"; // 1 line of content; line 2 is past-end
    const after = applyEdits(before, [
      op([{ startLineNumber: 2, startColumn: 1, endLineNumber: 2, endColumn: 1, text: "line2\n" }]),
    ]);
    expect(after).toBe("line1\nline2\n");
  });

  it("replaces the entire document (baseline -> full new content)", () => {
    const before = "old line A\nold line B\n";
    const after = applyEdits(before, [
      op([{ startLineNumber: 1, startColumn: 1, endLineNumber: 3, endColumn: 1, text: "brand new\n" }]),
    ]);
    expect(after).toBe("brand new\n");
  });

  it("deletes a span when the replacement text is empty", () => {
    const before = "keep DROP keep\n";
    const after = applyEdits(before, [
      op([{ startLineNumber: 1, startColumn: 5, endLineNumber: 1, endColumn: 10, text: "" }]),
    ]);
    expect(after).toBe("keep keep\n");
  });

  it("clamps a column that runs past the end of a line", () => {
    const before = "abc\n";
    // endColumn 99 is well past the 4-char line; must clamp, not throw or corrupt.
    const after = applyEdits(before, [
      op([{ startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 99, text: "Z" }]),
    ]);
    expect(after).toBe("Z");
  });

  it("returns the input unchanged when there are no operations", () => {
    expect(applyEdits("unchanged\n", [])).toBe("unchanged\n");
  });
});
