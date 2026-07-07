export type ExplainErrorKind = "unavailable" | "blocked" | "stopped" | "generic";

export interface ExplainErrorState {
  kind: ExplainErrorKind;
  message: string;
  canRetry: boolean;
}

/** A host-free view of a thrown language-model error (extracted from vscode.LanguageModelError). */
export interface LmErrorInput {
  code?: string;
  message?: string;
  cancelled?: boolean;
}

/** Maps a language-model failure to a calm inline state (V3-Q9). Pure; no vscode dependency. */
export function mapLmError(input: LmErrorInput): ExplainErrorState {
  if (input.cancelled) {
    return { kind: "stopped", message: "Stopped. Showing the partial explanation.", canRetry: false };
  }

  switch (input.code) {
    case "NoPermissions":
      return {
        kind: "unavailable",
        message: "Language model unavailable — Explain needs Copilot access. Enable Copilot and try again.",
        canRetry: false,
      };
    case "Blocked":
      return {
        kind: "blocked",
        message: "The request was blocked or a rate limit was reached. Try again in a moment.",
        canRetry: true,
      };
    case "NotFound":
      return {
        kind: "unavailable",
        message: "No language model is available. Make sure Copilot is enabled, then try again.",
        canRetry: false,
      };
    default:
      return {
        kind: "generic",
        message: "Something went wrong generating this explanation.",
        canRetry: true,
      };
  }
}
