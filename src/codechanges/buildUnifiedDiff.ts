import type { DiffLine, DiffHunk, DiffModel, FileChangeKind } from "./types";

export interface DiffOptions {
  /** Unchanged lines kept around each change. */
  contextLines?: number;
  /** Cap on rendered diff lines; when exceeded the hunks are truncated (stats stay exact). */
  maxLines?: number;
}

/** Split text into display lines, treating a single trailing newline as a terminator (empty => no lines). */
function toLines(text: string): string[] {
  if (text === "") return [];
  return text.endsWith("\n") ? text.slice(0, -1).split("\n") : text.split("\n");
}

type Op = DiffLine;

/** Ordered context/add/del stream between two texts (public helper for decoration placement). */
export function diffOps(before: string, after: string): DiffLine[] {
  return lcsDiff(toLines(before), toLines(after));
}

/** Longest-common-subsequence line diff producing an ordered context/del/add stream. */
function lcsDiff(a: string[], b: string[]): Op[] {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }
  const out: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: "context", text: a[i]! });
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      out.push({ type: "del", text: a[i]! });
      i++;
    } else {
      out.push({ type: "add", text: b[j]! });
      j++;
    }
  }
  while (i < n) out.push({ type: "del", text: a[i++]! });
  while (j < m) out.push({ type: "add", text: b[j++]! });
  return out;
}

/** Group the diff stream into hunks, keeping `context` unchanged lines around changes and collapsing gaps. */
function groupHunks(ops: Op[], context: number): DiffHunk[] {
  const changed = ops.map((o) => o.type !== "context");
  if (!changed.some(Boolean)) return [];

  const keep = new Array<boolean>(ops.length).fill(false);
  for (let i = 0; i < ops.length; i++) {
    if (changed[i]) {
      for (let k = Math.max(0, i - context); k <= Math.min(ops.length - 1, i + context); k++) keep[k] = true;
    }
  }

  const hunks: DiffHunk[] = [];
  let current: DiffLine[] | null = null;
  for (let i = 0; i < ops.length; i++) {
    if (keep[i]) {
      if (!current) current = [];
      current.push(ops[i]!);
    } else if (current) {
      hunks.push({ lines: current });
      current = null;
    }
  }
  if (current) hunks.push({ lines: current });
  return hunks;
}

/**
 * Build a unified diff model from before/after text. `adds`/`dels` are always the exact totals;
 * for huge diffs the rendered hunks are capped (`truncated: true`). Binary files pass `kind: "binary"`
 * to omit the body.
 */
export function buildUnifiedDiff(
  before: string,
  after: string,
  kind: FileChangeKind = "modified",
  opts: DiffOptions = {},
): DiffModel {
  if (kind === "binary" || kind === "oversized") {
    return { kind, hunks: [], adds: 0, dels: 0, truncated: false, omitted: kind === "binary" ? "binary" : "oversized" };
  }
  const context = opts.contextLines ?? 3;
  const maxLines = opts.maxLines ?? 1000;

  const ops = lcsDiff(toLines(before), toLines(after));
  const adds = ops.filter((o) => o.type === "add").length;
  const dels = ops.filter((o) => o.type === "del").length;

  let hunks = groupHunks(ops, context);

  let truncated = false;
  let emitted = 0;
  const capped: DiffHunk[] = [];
  for (const h of hunks) {
    if (emitted >= maxLines) {
      truncated = true;
      break;
    }
    const room = maxLines - emitted;
    if (h.lines.length <= room) {
      capped.push(h);
      emitted += h.lines.length;
    } else {
      capped.push({ lines: h.lines.slice(0, room) });
      emitted += room;
      truncated = true;
      break;
    }
  }
  hunks = capped;

  return { kind, hunks, adds, dels, truncated };
}
