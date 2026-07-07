import type { ExplainTurnInput } from "./types";

/**
 * A stable digest of a turn's *recorded content* — the prompt and what it did (its answer prose).
 * Used to detect when the turn itself was edited or re-run, which is the only thing that makes a saved
 * explanation wrong. It deliberately EXCLUDES on-disk file state: files the response touched keep
 * changing after the prompt (that's normal history) and must not invalidate the explanation.
 */
export function fingerprintTurn(input: ExplainTurnInput): string {
  const canonical = input.prompt + "\u0000" + input.answerText;
  return djb2(canonical);
}

/** Small, fast, non-cryptographic string hash — enough to detect content changes. Shared by fingerprintRange. */
export function djb2(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(36) + "-" + text.length.toString(36);
}
