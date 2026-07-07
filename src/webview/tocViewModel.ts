import type { Session } from "../transcript/types";
import type { Bookmark } from "../bookmarks/BookmarkStore";
import { resolveRange, rangeLabel } from "./turnGroups";

/** A row in the ToC's all-turns list (navigation + range-selection surface). */
export interface TocRow {
  id: string;
  number: number;
  promptSnippet: string;
  bookmarked: boolean;
  inGroup: boolean;
  changedCode: boolean;
}

/** An entry in the ToC's "Saved" zone: a single-turn bookmark or a multi-turn group. */
export interface SavedEntry {
  id: string;
  label: string;
  startId: string;
  endId: string;
  memberCount: number;
  isGroup: boolean;
  /** Host-annotated: a saved (group) explanation exists for this span. */
  hasExplanation?: boolean;
}

export interface TocModel {
  saved: SavedEntry[];
  turns: TocRow[];
}

export interface TocOptions {
  changedCodeTurnIds?: Set<string>;
}

/** Pure view-model for the Table-of-Contents pane: all-turns rows + the "Saved" zone. Host-free. */
export function buildTocModel(session: Session, bookmarks: Bookmark[], opts: TocOptions = {}): TocModel {
  const orderedIds = session.turns.map((turn) => turn.id);

  const turns: TocRow[] = session.turns.map((turn, index) => ({
    id: turn.id,
    number: index + 1,
    promptSnippet: turn.prompt,
    bookmarked: false,
    inGroup: false,
    changedCode: opts.changedCodeTurnIds?.has(turn.id) ?? false,
  }));

  const saved: SavedEntry[] = [];
  for (const b of bookmarks) {
    const range = resolveRange(orderedIds, b.startRequestId, b.endRequestId);
    if (!range) continue; // span not in this session
    const memberCount = range.members.length;
    const isGroup = memberCount >= 2;

    const label = b.description && b.description.length > 0
      ? b.description
      : isGroup
        ? rangeLabel(orderedIds, b.startRequestId, b.endRequestId)
        : session.turns[range.startIndex]!.prompt;

    saved.push({
      id: `${b.startRequestId}::${b.endRequestId}`,
      label,
      startId: b.startRequestId,
      endId: b.endRequestId,
      memberCount,
      isGroup,
    });

    for (let i = range.startIndex; i <= range.endIndex; i++) {
      if (isGroup) turns[i]!.inGroup = true;
      else turns[i]!.bookmarked = true;
    }
  }

  return { saved, turns };
}
