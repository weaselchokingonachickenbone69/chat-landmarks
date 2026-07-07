import type { EditOperation, TextEdit } from "./types";

/** Byte offsets of the start of each line (index 0 = line 1). */
function lineStarts(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

/** Resolve a 1-based (line, column) to an absolute offset, clamped to the document. */
function offsetOf(starts: number[], textLength: number, line: number, column: number): number {
  if (line - 1 < starts.length) {
    const off = starts[line - 1]! + (column - 1);
    return Math.min(Math.max(off, 0), textLength);
  }
  return textLength;
}

/** Apply one operation's edits (original coordinates, non-overlapping) right-to-left. */
function applyEditSet(text: string, edits: TextEdit[]): string {
  const starts = lineStarts(text);
  const len = text.length;
  const resolved = edits.map((e) => ({
    start: offsetOf(starts, len, e.range.startLineNumber, e.range.startColumn),
    end: offsetOf(starts, len, e.range.endLineNumber, e.range.endColumn),
    text: e.text ?? "",
  }));
  resolved.sort((a, b) => b.start - a.start);
  let out = text;
  for (const r of resolved) {
    out = out.slice(0, r.start) + r.text + out.slice(r.end);
  }
  return out;
}

/**
 * Reconstruct the "after" text by applying edit operations to "before".
 * Operations are applied in ascending epoch order, each on the prior result.
 */
export function applyEdits(before: string, operations: EditOperation[]): string {
  const ordered = [...operations].sort((a, b) => (a.epoch ?? 0) - (b.epoch ?? 0));
  let text = before;
  for (const op of ordered) {
    text = applyEditSet(text, op.edits ?? []);
  }
  return text;
}
