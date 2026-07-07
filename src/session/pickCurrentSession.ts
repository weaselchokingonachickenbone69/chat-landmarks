export interface SessionFile {
  path: string;
  modifiedMs: number;
  /** File size in bytes; used (with mtime) to invalidate parse caches when a session is appended to. */
  size?: number;
}

/** Returns a new array ordered newest-first, stable for equal timestamps. */
export function orderByRecency(candidates: SessionFile[]): SessionFile[] {
  return candidates
    .map((file, index) => ({ file, index }))
    .sort((a, b) => b.file.modifiedMs - a.file.modifiedMs || a.index - b.index)
    .map((entry) => entry.file);
}

export function pickCurrentSession(candidates: SessionFile[]): string | null {
  const ordered = orderByRecency(candidates);
  return ordered.length > 0 ? ordered[0]!.path : null;
}

/** A session candidate for the pin-aware selector, keyed by stable sessionId. */
export interface SessionCandidate {
  sessionId: string;
  modifiedMs: number;
  hasTurns: boolean;
}

export interface SessionChoice {
  sessionId: string | null;
  mode: "auto" | "pinned";
}

/**
 * Choose the session to show. A valid pin (present among candidates and non-empty) wins and reports
 * mode "pinned"; otherwise auto-follow picks the most-recent session with turns (falling back to the
 * most-recent overall so notices still surface), reporting mode "auto".
 */
export function chooseSession(
  candidates: SessionCandidate[],
  opts: { pinnedSessionId?: string | null } = {},
): SessionChoice {
  const pinned = opts.pinnedSessionId;
  if (pinned) {
    const match = candidates.find((c) => c.sessionId === pinned && c.hasTurns);
    if (match) return { sessionId: match.sessionId, mode: "pinned" };
  }

  const ordered = candidates
    .map((candidate, index) => ({ candidate, index }))
    .sort((a, b) => b.candidate.modifiedMs - a.candidate.modifiedMs || a.index - b.index)
    .map((entry) => entry.candidate);

  const firstWithTurns = ordered.find((c) => c.hasTurns);
  const chosen = firstWithTurns ?? ordered[0];
  return { sessionId: chosen ? chosen.sessionId : null, mode: "auto" };
}
