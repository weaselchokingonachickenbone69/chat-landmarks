/** Pure, host-free types for Explain context assembly (no `vscode` dependency, so it's unit-testable). */

export type ChatRole = "user" | "assistant";

/** A minimal chat message; the host maps this to vscode.LanguageModelChatMessage.User/Assistant. */
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** A file changed by the turn, as fed to the explainer (compact — diff text already built + capped upstream is fine). */
export interface ExplainFileChange {
  basename: string;
  path: string;
  kind: "created" | "deleted" | "modified" | "renamed" | "binary" | "oversized";
  /** Unified-diff text for this file, or null when unavailable (binary/oversized/pruned). */
  diffText: string | null;
}

/** A terminal command the turn ran. */
export interface ExplainCommand {
  command: string;
  output?: string;
}

/** Everything the builder needs about a turn to assemble a bounded explain payload. */
export interface ExplainTurnInput {
  prompt: string;
  /** The answer prose (reasoning + markdown), already stripped of tool/file-action noise. */
  answerText: string;
  /** Counts of collapsed tool/file actions, e.g. { read: 10, edited: 5 }. */
  actionCounts: Record<string, number>;
  files: ExplainFileChange[];
  commands: ExplainCommand[];
}

export interface BuildContextOptions {
  /** Total token budget for the assembled messages. */
  tokenBudget: number;
  /** Counts tokens for a string (injected; the host passes model.countTokens, which is async). */
  countTokens: (text: string) => number | PromiseLike<number>;
  /** Max diff lines to keep per file before capping (default 40). */
  perFileDiffLineCap?: number;
  /** The leading instruction text. Defaults to the static template constant when omitted (back-compat);
   *  the host injects buildExplainInstructions(settings, mode) output to honor the user's settings. */
  instructions?: string;
}
