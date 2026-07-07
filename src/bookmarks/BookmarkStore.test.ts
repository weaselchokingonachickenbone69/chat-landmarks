import { describe, it, expect } from "vitest";
import { BookmarkStore } from "./BookmarkStore";

describe("BookmarkStore", () => {
  it("adds a single-turn bookmark and lists it", () => {
    const store = new BookmarkStore();

    store.add("s1", "r1", "auth refactor");

    const all = store.list();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({
      sessionId: "s1",
      startRequestId: "r1",
      endRequestId: "r1",
      description: "auth refactor",
    });
  });

  it("reports whether a turn is bookmarked", () => {
    const store = new BookmarkStore();
    expect(store.isBookmarked("s1", "r1")).toBe(false);
    store.add("s1", "r1", null);
    expect(store.isBookmarked("s1", "r1")).toBe(true);
    expect(store.isBookmarked("s1", "r2")).toBe(false);
    expect(store.isBookmarked("other", "r1")).toBe(false);
  });

  it("removes a bookmark", () => {
    const store = new BookmarkStore();
    store.add("s1", "r1", null);
    store.remove("s1", "r1");
    expect(store.isBookmarked("s1", "r1")).toBe(false);
    expect(store.list()).toHaveLength(0);
  });

  it("renames a bookmark's description", () => {
    const store = new BookmarkStore();
    store.add("s1", "r1", null);
    store.rename("s1", "r1", "renamed");
    expect(store.get("s1", "r1")?.description).toBe("renamed");
  });

  it("returns only the bookmarks for a given session", () => {
    const store = new BookmarkStore();
    store.add("s1", "r1", null);
    store.add("s2", "r9", null);
    store.add("s1", "r2", null);
    expect(store.forSession("s1").map((b) => b.startRequestId)).toEqual(["r1", "r2"]);
  });

  it("does not duplicate when the same turn is added twice (updates description)", () => {
    const store = new BookmarkStore();
    store.add("s1", "r1", "first");
    store.add("s1", "r1", "second");
    expect(store.list()).toHaveLength(1);
    expect(store.get("s1", "r1")?.description).toBe("second");
  });

  it("invokes the onChange hook with the full set after each mutation", () => {
    const snapshots: number[] = [];
    const store = new BookmarkStore((all) => snapshots.push(all.length));
    store.add("s1", "r1", null);
    store.add("s1", "r2", null);
    store.remove("s1", "r1");
    expect(snapshots).toEqual([1, 2, 1]);
  });

  describe("range generalization", () => {
    it("adds a multi-turn range bookmark and retrieves it by its span", () => {
      const store = new BookmarkStore();

      store.addRange("s1", "r2", "r4", "the refactor");

      expect(store.getRange("s1", "r2", "r4")).toMatchObject({
        sessionId: "s1",
        startRequestId: "r2",
        endRequestId: "r4",
        description: "the refactor",
      });
    });

    it("lets two overlapping ranges coexist (no disjointness constraint)", () => {
      const store = new BookmarkStore();
      store.addRange("s1", "r1", "r3", "A");
      store.addRange("s1", "r2", "r4", "B");
      expect(store.list()).toHaveLength(2);
    });

    it("keeps a single-turn bookmark and a range starting on the same turn distinct", () => {
      const store = new BookmarkStore();
      store.add("s1", "r1", "single");
      store.addRange("s1", "r1", "r3", "range");
      expect(store.list()).toHaveLength(2);
      expect(store.get("s1", "r1")?.description).toBe("single");
      expect(store.getRange("s1", "r1", "r3")?.description).toBe("range");
    });

    it("updates the description when the same span is added twice (no duplicate)", () => {
      const store = new BookmarkStore();
      store.addRange("s1", "r2", "r4", "first");
      store.addRange("s1", "r2", "r4", "second");
      expect(store.list()).toHaveLength(1);
      expect(store.getRange("s1", "r2", "r4")?.description).toBe("second");
    });

    it("removes only the exact span, leaving an overlapping one", () => {
      const store = new BookmarkStore();
      store.addRange("s1", "r1", "r3", "A");
      store.addRange("s1", "r2", "r4", "B");
      store.removeRange("s1", "r1", "r3");
      expect(store.list().map((b) => b.description)).toEqual(["B"]);
    });

    it("renames a range's description", () => {
      const store = new BookmarkStore();
      store.addRange("s1", "r2", "r4", null);
      store.renameRange("s1", "r2", "r4", "named");
      expect(store.getRange("s1", "r2", "r4")?.description).toBe("named");
    });

    it("returns every saved span containing a turn (overlaps included)", () => {
      const store = new BookmarkStore();
      store.add("s1", "r1", "single");
      store.addRange("s1", "r1", "r3", "A");
      store.addRange("s1", "r2", "r4", "B");
      const ids = ["r1", "r2", "r3", "r4", "r5"];

      expect(store.containing("s1", "r2", ids).map((b) => b.description)).toEqual(["A", "B"]);
      expect(store.containing("s1", "r1", ids).map((b) => b.description)).toEqual(["single", "A"]);
    });
  });
});
