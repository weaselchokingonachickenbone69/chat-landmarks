import type { FileChange, FileChangeKind } from "./types";

/**
 * Collapse the per-turn changes of a group's members (in range order) into the NET change per file:
 * the union of files touched anywhere in the range, each with `before` = the first member's before and
 * `after` = the last member's after. Files created-and-deleted (or otherwise round-tripped to no change)
 * within the range are omitted. This is the group analogue of a single turn's `changesFor`.
 */
export function aggregateRangeChanges(perMemberChanges: FileChange[][]): FileChange[] {
  const firstByUri = new Map<string, FileChange>();
  const lastByUri = new Map<string, FileChange>();
  const order: string[] = [];

  for (const member of perMemberChanges) {
    for (const change of member) {
      if (!firstByUri.has(change.uri)) {
        firstByUri.set(change.uri, change);
        order.push(change.uri);
      }
      lastByUri.set(change.uri, change);
    }
  }

  const net: FileChange[] = [];
  for (const uri of order) {
    const first = firstByUri.get(uri)!;
    const last = lastByUri.get(uri)!;
    const merged = netChange(first, last);
    if (merged) net.push(merged);
  }
  return net;
}

function netChange(first: FileChange, last: FileChange): FileChange | null {
  if (last.kind === "binary" || last.kind === "oversized") {
    return { ...last, before: first.before };
  }

  // A rename is a real net change regardless of content equality; preserve the kind + oldPath.
  if (last.kind === "renamed") {
    const merged: FileChange = {
      uri: last.uri,
      path: last.path,
      basename: last.basename,
      kind: "renamed",
      before: first.before,
      after: last.after,
    };
    if (last.oldPath !== undefined) merged.oldPath = last.oldPath;
    return merged;
  }

  const existedBefore = first.kind !== "created";
  const existsAfter = last.kind !== "deleted";

  if (!existedBefore && !existsAfter) return null; // created and deleted within the range
  if (existedBefore && existsAfter && first.before === last.after) return null; // round-tripped to no change

  const kind: FileChangeKind = !existedBefore ? "created" : !existsAfter ? "deleted" : "modified";
  const merged: FileChange = {
    uri: last.uri,
    path: last.path,
    basename: last.basename,
    kind,
    before: first.before,
    after: last.after,
  };
  if (last.oldPath !== undefined) merged.oldPath = last.oldPath;
  return merged;
}
