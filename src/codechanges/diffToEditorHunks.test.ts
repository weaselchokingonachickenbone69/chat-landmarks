import { describe, it, expect } from "vitest";
import { diffToEditorHunks } from "./diffToEditorHunks";

describe("diffToEditorHunks", () => {
  it("reports no hunks for identical text", () => {
    const h = diffToEditorHunks("a\nb\nc\n", "a\nb\nc\n");
    expect(h.changed).toEqual([]);
    expect(h.deletions).toEqual([]);
  });

  it("marks a pure insertion as a changed range in the after file", () => {
    const h = diffToEditorHunks("a\nb\n", "a\nX\nb\n");
    expect(h.changed).toEqual([{ startLine: 1, endLine: 1 }]);
    expect(h.deletions).toEqual([]);
  });

  it("groups consecutive insertions (append at end) into one range", () => {
    const h = diffToEditorHunks("a\n", "a\nb\nc\n");
    expect(h.changed).toEqual([{ startLine: 1, endLine: 2 }]);
    expect(h.deletions).toEqual([]);
  });

  it("records a pure deletion at the after-line position with the removed text", () => {
    const h = diffToEditorHunks("a\nb\nc\n", "a\nc\n");
    expect(h.changed).toEqual([]);
    expect(h.deletions).toEqual([{ afterLine: 1, removed: ["b"] }]);
  });

  it("represents a modified line as a changed range plus the old text as a deletion at that line", () => {
    const h = diffToEditorHunks("a\nb\nc\n", "a\nB\nc\n");
    expect(h.changed).toEqual([{ startLine: 1, endLine: 1 }]);
    expect(h.deletions).toEqual([{ afterLine: 1, removed: ["b"] }]);
  });

  it("groups consecutive deletions into one entry", () => {
    const h = diffToEditorHunks("a\nb\nc\nd\n", "a\nd\n");
    expect(h.changed).toEqual([]);
    expect(h.deletions).toEqual([{ afterLine: 1, removed: ["b", "c"] }]);
  });

  it("handles a trailing deletion at the end of the file", () => {
    const h = diffToEditorHunks("a\nb\nc\n", "a\n");
    expect(h.changed).toEqual([]);
    expect(h.deletions).toEqual([{ afterLine: 1, removed: ["b", "c"] }]);
  });

  it("treats a created file (empty before) as one changed range covering all lines", () => {
    const h = diffToEditorHunks("", "one\ntwo\n");
    expect(h.changed).toEqual([{ startLine: 0, endLine: 1 }]);
    expect(h.deletions).toEqual([]);
  });
});
