/** A saved span of contiguous turns, identified by its endpoints. */
export interface Span {
  startId: string;
  endId: string;
}

export interface ResolvedRange {
  members: string[];
  startIndex: number;
  endIndex: number;
}

/**
 * Resolve a [startId, endId] span over the ordered turn list into its member ids and positions.
 * Endpoint order does not matter. Returns null if either endpoint is not in the list.
 */
export function resolveRange(orderedIds: string[], startId: string, endId: string): ResolvedRange | null {
  const a = orderedIds.indexOf(startId);
  const b = orderedIds.indexOf(endId);
  if (a === -1 || b === -1) return null;
  const startIndex = Math.min(a, b);
  const endIndex = Math.max(a, b);
  return { members: orderedIds.slice(startIndex, endIndex + 1), startIndex, endIndex };
}

/**
 * Default label for a span: "Turns X–Y" (1-based positions) for a multi-turn span, or "Turn X"
 * for a single turn. Returns "" if the span cannot be resolved.
 */
export function rangeLabel(orderedIds: string[], startId: string, endId: string): string {
  const range = resolveRange(orderedIds, startId, endId);
  if (!range) return "";
  const from = range.startIndex + 1;
  const to = range.endIndex + 1;
  return from === to ? `Turn ${from}` : `Turns ${from}–${to}`;
}

/** True when two spans share at least one member turn. Adjacent (touching) spans do not overlap. */
export function rangesOverlap(orderedIds: string[], a: Span, b: Span): boolean {
  const ra = resolveRange(orderedIds, a.startId, a.endId);
  const rb = resolveRange(orderedIds, b.startId, b.endId);
  if (!ra || !rb) return false;
  return ra.startIndex <= rb.endIndex && rb.startIndex <= ra.endIndex;
}

/** Return every span whose resolved range contains the given turn id (overlaps included). */
export function spansContaining<T extends Span>(orderedIds: string[], spans: T[], turnId: string): T[] {
  const pos = orderedIds.indexOf(turnId);
  if (pos === -1) return [];
  return spans.filter((span) => {
    const range = resolveRange(orderedIds, span.startId, span.endId);
    return range !== null && range.startIndex <= pos && pos <= range.endIndex;
  });
}
