import { applyEdits } from "./applyEdits";
import type { CodeTimeline, EditOperation, FileChange, FileChangeKind, FileSummary } from "./types";

interface UriLike {
  external?: string;
  path?: string;
  fsPath?: string;
  scheme?: string;
}

interface RawOperation {
  type?: string;
  uri?: UriLike;
  requestId?: string;
  epoch?: number;
  edits?: { range: EditOperation["edits"][number]["range"]; text: string }[];
}

/** Per (turn, file) accumulator built without reconstructing content. */
interface FileOps {
  uri: string;
  path: string;
  created: boolean;
  deleted: boolean;
  operations: EditOperation[];
  minEpoch: number;
}

function uriKey(u: UriLike | undefined): string {
  if (!u) return "";
  return u.external ?? u.path ?? u.fsPath ?? "";
}
function uriPath(u: UriLike | undefined): string {
  if (!u) return "";
  return u.path ?? u.fsPath ?? u.external ?? "";
}
function basenameOf(path: string): string {
  const clean = path.replace(/[/\\]+$/, "");
  const idx = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

const EMPTY_TIMELINE: CodeTimeline = {
  version: 0,
  degraded: true,
  changedRequestIds: [],
  summaryFor: () => [],
  changesFor: () => [],
};

/**
 * Parse a Copilot `chatEditingSessions/<id>/state.json` (version 2) into our stable code-timeline.
 * Unknown/malformed input degrades to an empty timeline rather than throwing.
 */
export function parseEditingSession(bytes: string): CodeTimeline {
  let root: unknown;
  try {
    root = JSON.parse(bytes);
  } catch {
    return EMPTY_TIMELINE;
  }
  const state = root as { version?: number; timeline?: { fileBaselines?: unknown[]; operations?: RawOperation[] } };
  const timeline = state?.timeline;
  if (!timeline || !Array.isArray(timeline.operations)) {
    return { ...EMPTY_TIMELINE, version: typeof state?.version === "number" ? state.version : 0 };
  }

  const baselines = new Map<string, string>();
  for (const entry of timeline.fileBaselines ?? []) {
    if (Array.isArray(entry) && typeof entry[0] === "string") {
      const val = entry[1] as { content?: string } | undefined;
      if (val && typeof val.content === "string") baselines.set(entry[0], val.content);
    }
  }

  // Group operations by requestId -> uri, preserving order of first appearance.
  const order: string[] = [];
  const byRequest = new Map<string, Map<string, FileOps>>();
  for (const op of timeline.operations) {
    const requestId = op?.requestId;
    if (typeof requestId !== "string") continue;
    const key = uriKey(op.uri);
    if (!key) continue;
    if (!byRequest.has(requestId)) {
      byRequest.set(requestId, new Map());
      order.push(requestId);
    }
    const files = byRequest.get(requestId)!;
    if (!files.has(key)) {
      files.set(key, { uri: key, path: uriPath(op.uri), created: false, deleted: false, operations: [], minEpoch: op.epoch ?? 0 });
    }
    const rec = files.get(key)!;
    const epoch = op.epoch ?? 0;
    rec.minEpoch = Math.min(rec.minEpoch, epoch);
    if (op.type === "create") rec.created = true;
    else if (op.type === "delete") rec.deleted = true;
    else if (op.type === "textEdit" && Array.isArray(op.edits)) rec.operations.push({ epoch, edits: op.edits });
  }

  function classify(rec: FileOps): FileChangeKind {
    if (rec.created) return "created";
    if (rec.deleted) return "deleted";
    return "modified";
  }

  function summaryFor(requestId: string): FileSummary[] {
    const files = byRequest.get(requestId);
    if (!files) return [];
    return [...files.values()].map((rec) => ({
      uri: rec.uri,
      path: rec.path,
      basename: basenameOf(rec.path),
      kind: classify(rec),
    }));
  }

  function changesFor(requestId: string): FileChange[] {
    const files = byRequest.get(requestId);
    if (!files) return [];
    return [...files.values()].map((rec) => {
      const kind = classify(rec);
      const before = rec.created ? "" : baselines.get(`${rec.uri}::${requestId}`) ?? "";
      const after = rec.deleted ? "" : applyEdits(before, rec.operations);
      return {
        uri: rec.uri,
        path: rec.path,
        basename: basenameOf(rec.path),
        kind,
        before,
        after,
      };
    });
  }

  return {
    version: typeof state.version === "number" ? state.version : 0,
    degraded: false,
    changedRequestIds: order,
    summaryFor,
    changesFor,
  };
}
