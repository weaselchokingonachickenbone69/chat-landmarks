import { spansContaining } from "../webview/turnGroups";

export interface Bookmark {
  sessionId: string;
  startRequestId: string;
  endRequestId: string;
  description: string | null;
  createdAt: string;
}

export class BookmarkStore {
  private bookmarks: Bookmark[] = [];

  constructor(private readonly onChange: (all: Bookmark[]) => void = () => {}) {}

  hydrate(initial: Bookmark[]): void {
    this.bookmarks = [...initial];
  }

  list(): Bookmark[] {
    return [...this.bookmarks];
  }

  add(sessionId: string, turnId: string, description: string | null): Bookmark {
    return this.addRange(sessionId, turnId, turnId, description);
  }

  /** Add (or update the description of) a range bookmark identified by its exact span. Overlap allowed. */
  addRange(sessionId: string, startId: string, endId: string, description: string | null): Bookmark {
    const existing = this.getRange(sessionId, startId, endId);
    if (existing) {
      existing.description = description;
      this.onChange(this.list());
      return existing;
    }
    const bookmark: Bookmark = {
      sessionId,
      startRequestId: startId,
      endRequestId: endId,
      description,
      createdAt: new Date().toISOString(),
    };
    this.bookmarks.push(bookmark);
    this.onChange(this.list());
    return bookmark;
  }

  remove(sessionId: string, turnId: string): void {
    this.removeRange(sessionId, turnId, turnId);
  }

  removeRange(sessionId: string, startId: string, endId: string): void {
    const before = this.bookmarks.length;
    this.bookmarks = this.bookmarks.filter(
      (b) => !(b.sessionId === sessionId && b.startRequestId === startId && b.endRequestId === endId),
    );
    if (this.bookmarks.length !== before) this.onChange(this.list());
  }

  rename(sessionId: string, turnId: string, description: string | null): void {
    this.renameRange(sessionId, turnId, turnId, description);
  }

  renameRange(sessionId: string, startId: string, endId: string, description: string | null): void {
    const existing = this.getRange(sessionId, startId, endId);
    if (!existing) return;
    existing.description = description;
    this.onChange(this.list());
  }

  get(sessionId: string, turnId: string): Bookmark | undefined {
    return this.getRange(sessionId, turnId, turnId);
  }

  getRange(sessionId: string, startId: string, endId: string): Bookmark | undefined {
    return this.bookmarks.find(
      (b) => b.sessionId === sessionId && b.startRequestId === startId && b.endRequestId === endId,
    );
  }

  isBookmarked(sessionId: string, turnId: string): boolean {
    return this.get(sessionId, turnId) !== undefined;
  }

  /** All saved spans in this session whose range contains the given turn (overlaps included). */
  containing(sessionId: string, turnId: string, orderedIds: string[]): Bookmark[] {
    const tagged = this.forSession(sessionId).map((b) => ({
      startId: b.startRequestId,
      endId: b.endRequestId,
      bookmark: b,
    }));
    return spansContaining(orderedIds, tagged, turnId).map((t) => t.bookmark);
  }

  forSession(sessionId: string): Bookmark[] {
    return this.bookmarks.filter((b) => b.sessionId === sessionId);
  }
}
