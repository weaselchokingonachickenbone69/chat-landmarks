/** Internal, stable model for v2 "code changes" — decoupled from Copilot's editing-session schema. */

/** A VS Code text range: 1-based line and column, end-exclusive. */
export interface EditRange {
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
}

/** A single text replacement over a range. */
export interface TextEdit {
  range: EditRange;
  text: string;
}

/** One edit operation for a (turn, file), carrying its epoch for ordering. */
export interface EditOperation {
  epoch: number;
  edits: TextEdit[];
}

/** How a file was affected by a turn. */
export type FileChangeKind =
  | "created"
  | "deleted"
  | "modified"
  | "renamed"
  | "binary"
  | "oversized";

/** A single line in a rendered unified diff. */
export interface DiffLine {
  type: "context" | "add" | "del";
  text: string;
}

/** A contiguous block of diff lines (changes plus surrounding context). */
export interface DiffHunk {
  lines: DiffLine[];
}

/** A rendered unified diff plus its stats. `adds`/`dels` are always the true totals. */
export interface DiffModel {
  kind: FileChangeKind;
  hunks: DiffHunk[];
  adds: number;
  dels: number;
  /** True when the rendered hunks were capped (huge diff); stats remain the true totals. */
  truncated: boolean;
  /** Set when no diff body is rendered on purpose (binary/oversized files). */
  omitted?: "binary" | "oversized";
}

/** A single file touched by a turn, with its reconstructed before/after. */
export interface FileChange {
  /** Full URI string (Copilot's `external` form), used as a stable identity + for "open full diff". */
  uri: string;
  /** Filesystem-style path for display. */
  path: string;
  /** Last path segment. */
  basename: string;
  kind: FileChangeKind;
  before: string;
  after: string;
  /** Previous path when `kind` is "renamed". */
  oldPath?: string;
}

/** A cheap, reconstruction-free descriptor of one file in a turn (drives the ✎ glyph and file counts). */
export interface FileSummary {
  uri: string;
  path: string;
  basename: string;
  kind: FileChangeKind;
}

/**
 * The stable, anti-corruption model over a Copilot editing-session. The cheap summary
 * (`changedRequestIds`, `summaryFor`) never reconstructs content; `changesFor` reconstructs a
 * single turn's before/after lazily.
 */
export interface CodeTimeline {
  version: number;
  degraded: boolean;
  changedRequestIds: string[];
  summaryFor(requestId: string): FileSummary[];
  changesFor(requestId: string): FileChange[];
}


