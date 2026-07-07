import { diffOps } from "./buildUnifiedDiff";

/** A 0-based inclusive line range in the "after" text (added or modified lines). */
export interface ChangedRange {
  startLine: number;
  endLine: number;
}

/** A group of lines removed at a position in the "after" text (afterLine = line now at that position). */
export interface Deletion {
  afterLine: number;
  removed: string[];
}

export interface EditorHunks {
  changed: ChangedRange[];
  deletions: Deletion[];
}

/**
 * Maps a before→after text change onto the AFTER document's coordinates, for painting editor decorations:
 *  - `changed`: line ranges that are new/modified (green whole-line highlight targets).
 *  - `deletions`: removed line groups, anchored at the after-line position where they used to be
 *    (red gutter marker + hover targets).
 */
export function diffToEditorHunks(before: string, after: string): EditorHunks {
  const ops = diffOps(before, after);
  const changed: ChangedRange[] = [];
  const deletions: Deletion[] = [];

  let afterLine = 0;
  let addRun: ChangedRange | null = null;
  let delRun: Deletion | null = null;

  const closeAdd = (): void => {
    if (addRun) {
      changed.push(addRun);
      addRun = null;
    }
  };
  const closeDel = (): void => {
    if (delRun) {
      deletions.push(delRun);
      delRun = null;
    }
  };

  for (const op of ops) {
    if (op.type === "add") {
      closeDel();
      if (!addRun) addRun = { startLine: afterLine, endLine: afterLine };
      else addRun.endLine = afterLine;
      afterLine++;
    } else if (op.type === "del") {
      closeAdd();
      if (!delRun) delRun = { afterLine, removed: [] };
      delRun.removed.push(op.text);
    } else {
      closeAdd();
      closeDel();
      afterLine++;
    }
  }
  closeAdd();
  closeDel();

  return { changed, deletions };
}
