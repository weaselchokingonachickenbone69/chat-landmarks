import { replaySession } from "./parseTranscript";

/** Lightweight session metadata: everything the picker / auto-follow needs, WITHOUT mapping any turn. */
export interface SessionMeta {
  version: number;
  sessionId: string;
  title: string;
  turnCount: number;
}

/**
 * Parses just the metadata from a transcript — replays the append-log to reconstruct state, then reads
 * the title and request count. Deliberately skips the expensive per-turn `mapResponseParts` work in
 * `parseTranscript`, so scanning many sessions (to pick or list one) stays cheap.
 */
export function parseSessionMeta(raw: string): SessionMeta {
  const state = replaySession(raw);
  const requests: unknown[] = state?.requests ?? [];
  return {
    version: state?.version ?? 0,
    sessionId: state?.sessionId ?? "",
    title: state?.customTitle ?? "",
    turnCount: Array.isArray(requests) ? requests.length : 0,
  };
}
