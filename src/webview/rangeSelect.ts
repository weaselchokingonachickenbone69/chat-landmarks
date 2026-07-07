/**
 * Given an ordered turn-id list, a selection anchor, and a shift-target, return the contiguous
 * range of ids from anchor to target (inclusive), in list order — regardless of direction.
 * Returns [] if either id is not in the list.
 */
export function rangeSelect(orderedIds: string[], anchorId: string, targetId: string): string[] {
  const a = orderedIds.indexOf(anchorId);
  const t = orderedIds.indexOf(targetId);
  if (a === -1 || t === -1) return [];
  const lo = Math.min(a, t);
  const hi = Math.max(a, t);
  return orderedIds.slice(lo, hi + 1);
}
