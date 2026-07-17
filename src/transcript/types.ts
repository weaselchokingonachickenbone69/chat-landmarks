/** Icon category for a tool/action row, mapped to a glyph in the view. */
export type ToolIcon = "read" | "edit" | "run" | "search" | "web" | "check" | "think" | "tool";

/** An inline file/symbol reference embedded in a merged markdown block (rendered as a pill). */
export interface AnswerRef {
  id: number;
  uri: string;
  label: string;
  symbol: boolean;
}

export type AnswerSegment =
  | { kind: "markdown"; text: string; refs: AnswerRef[] }
  | { kind: "reasoning"; text: string }
  | { kind: "fileaction"; action: "read" | "edit"; verb: string; uri: string; label: string }
  | { kind: "tool"; icon: ToolIcon; title: string; detail: string | null; detailLang: string | null }
  | { kind: "followup"; label: string };

export interface Turn {
  id: string;
  prompt: string;
  answer: AnswerSegment[];
  filesChanged: string[];
  timestamp: number;
  modelId: string;
  mode: string;
  /** True once Copilot has finished the response (its request carries a `result`). Absent = unknown. */
  complete?: boolean;
  /**
   * Request ids of system-initiated follow-ups (terminal notifications / "may need input" popups) that were
   * folded into this user turn. Their code changes are attributed here so they surface under the causing prompt.
   */
  followUpIds: string[];
}

export interface Session {
  version: number;
  sessionId: string;
  title: string;
  turns: Turn[];
}
