import type { Session, Turn } from "./types";
import { mapResponseParts } from "../response/mapResponseParts";

/**
 * A single append-log operation from a Copilot `chatSessions/*.jsonl` line.
 * kind 0 = full snapshot in `v`; kind 1 = SET `v` at path `k`;
 * kind 2 = APPEND elements `v` at path `k` (optional `i` = start index).
 */
interface AppendLogOp {
  kind: number;
  k?: Array<string | number>;
  v?: any;
  i?: number;
}

export function parseTranscript(raw: string): Session {
  const state = replay(raw);
  const requests: any[] = state?.requests ?? [];

  return {
    version: state?.version ?? 0,
    sessionId: state?.sessionId ?? "",
    title: state?.customTitle ?? "",
    turns: requests.map(toTurn),
  };
}

/** Replays the append-log into the reconstructed raw session state (shared with metadata parsing). */
export function replaySession(raw: string): any {
  return replay(raw);
}

/** Maps one Copilot request object to our stable internal Turn (the anti-corruption seam). */
function toTurn(request: any): Turn {
  const { segments, filesChanged } = mapResponseParts(request?.response);
  return {
    id: request?.requestId ?? "",
    prompt: request?.message?.text ?? "",
    answer: segments,
    filesChanged,
    timestamp: typeof request?.timestamp === "number" ? request.timestamp : 0,
    modelId: request?.modelId ?? "",
    mode: request?.modeInfo?.modeKind ?? "",
    // Copilot writes `result` (timings/metadata) only when the response is finished. Its absence on the
    // newest request is our "still generating" signal.
    complete: request?.result != null,
  };
}

/** Replays the append-log into the reconstructed raw session object. */
function replay(raw: string): any {
  const lines = raw.split(/\r?\n/).filter((line) => line.length > 0);
  let state: any = null;

  for (const line of lines) {
    let op: AppendLogOp;
    try {
      op = JSON.parse(line);
    } catch {
      continue; // tolerate a truncated/garbage line (e.g. a mid-write final line)
    }

    if (op.kind === 0) {
      state = op.v;
      continue;
    }
    if (state == null || op.k == null) continue;

    const parent = navigateToParent(state, op.k);
    if (parent == null) continue;
    const key = op.k[op.k.length - 1] as string | number;

    if (op.kind === 1) {
      parent[key] = op.v;
    } else if (op.kind === 2) {
      if (!Array.isArray(parent[key])) parent[key] = [];
      const array = parent[key];
      const values = Array.isArray(op.v) ? op.v : [op.v];
      if (typeof op.i === "number") {
        const start = op.i;
        values.forEach((value: unknown, offset: number) => {
          array[start + offset] = value;
        });
      } else {
        for (const value of values) array.push(value);
      }
    }
  }

  return state;
}

function navigateToParent(root: any, path: Array<string | number>): any {
  let current = root;
  for (let i = 0; i < path.length - 1; i++) {
    if (current == null) return null;
    current = current[path[i] as string | number];
  }
  return current;
}
