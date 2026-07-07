import { describe, it, expect } from "vitest";
import { ExplainStore } from "./ExplainStore";

describe("ExplainStore", () => {
  it("stores an explanation and reads it back for the same turn", () => {
    const store = new ExplainStore();

    store.set("s1", "r1", "A one-line summary.\n\n### Why\nBecause.");

    expect(store.get("s1", "r1")?.content).toBe("A one-line summary.\n\n### Why\nBecause.");
  });

  it("replaces the explanation on regenerate instead of duplicating it", () => {
    const store = new ExplainStore();
    store.set("s1", "r1", "first version");
    store.set("s1", "r1", "regenerated version");

    expect(store.list()).toHaveLength(1);
    expect(store.get("s1", "r1")?.content).toBe("regenerated version");
  });

  it("reports whether a turn has a stored explanation", () => {
    const store = new ExplainStore();
    expect(store.has("s1", "r1")).toBe(false);
    store.set("s1", "r1", "x");
    expect(store.has("s1", "r1")).toBe(true);
    expect(store.has("s1", "r2")).toBe(false);
    expect(store.has("other", "r1")).toBe(false);
  });

  it("removes a stored explanation", () => {
    const store = new ExplainStore();
    store.set("s1", "r1", "x");
    store.remove("s1", "r1");
    expect(store.has("s1", "r1")).toBe(false);
    expect(store.list()).toHaveLength(0);
  });

  it("hydrates from persisted records and notifies on each mutation", () => {
    const snapshots: number[] = [];
    const store = new ExplainStore((all) => snapshots.push(all.length));
    store.hydrate([
      { sessionId: "s1", requestId: "r1", content: "old", createdAt: "2020-01-01T00:00:00Z" },
    ]);

    expect(store.get("s1", "r1")?.content).toBe("old");
    store.set("s1", "r2", "new");
    store.remove("s1", "r1");
    expect(snapshots).toEqual([2, 1]);
  });

  it("stores the model id and partial flag when provided", () => {
    const store = new ExplainStore();
    store.set("s1", "r1", "partial text", { modelId: "gpt-4o", partial: true });

    const rec = store.get("s1", "r1");
    expect(rec?.modelId).toBe("gpt-4o");
    expect(rec?.partial).toBe(true);
  });

  it("stores and round-trips a content fingerprint", () => {
    const store = new ExplainStore();
    store.set("s1", "r1", "text", { fingerprint: "abc-3" });
    expect(store.get("s1", "r1")?.fingerprint).toBe("abc-3");
  });

  describe("range key", () => {
    it("stores and reads a multi-turn range explanation", () => {
      const store = new ExplainStore();
      store.setRange("s1", "r2", "r4", "range summary", { fingerprint: "fp" });

      expect(store.getRange("s1", "r2", "r4")?.content).toBe("range summary");
      expect(store.hasRange("s1", "r2", "r4")).toBe(true);
    });

    it("keeps a single-turn and a range starting on the same turn distinct", () => {
      const store = new ExplainStore();
      store.set("s1", "r2", "single");
      store.setRange("s1", "r2", "r4", "range");

      expect(store.get("s1", "r2")?.content).toBe("single");
      expect(store.getRange("s1", "r2", "r4")?.content).toBe("range");
      expect(store.list()).toHaveLength(2);
    });

    it("upserts a range on regenerate instead of duplicating", () => {
      const store = new ExplainStore();
      store.setRange("s1", "r2", "r4", "first");
      store.setRange("s1", "r2", "r4", "second");

      expect(store.list()).toHaveLength(1);
      expect(store.getRange("s1", "r2", "r4")?.content).toBe("second");
    });

    it("removes a range explanation", () => {
      const store = new ExplainStore();
      store.setRange("s1", "r2", "r4", "x");
      store.removeRange("s1", "r2", "r4");
      expect(store.hasRange("s1", "r2", "r4")).toBe(false);
    });

    it("hydrates legacy single-id records so they resolve by range too", () => {
      const store = new ExplainStore();
      store.hydrate([
        { sessionId: "s1", requestId: "r1", content: "old", createdAt: "2020-01-01T00:00:00Z" },
      ]);

      expect(store.get("s1", "r1")?.content).toBe("old");
      expect(store.getRange("s1", "r1", "r1")?.content).toBe("old");
    });
  });
});
