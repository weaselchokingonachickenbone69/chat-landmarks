import { describe, it, expect } from "vitest";
import { resolveRange, rangeLabel, rangesOverlap, spansContaining } from "./turnGroups";

const ids = ["r1", "r2", "r3", "r4", "r5"];

describe("turnGroups", () => {
  describe("resolveRange", () => {
    it("resolves the member ids for a range, in order", () => {
      expect(resolveRange(ids, "r2", "r4")?.members).toEqual(["r2", "r3", "r4"]);
    });

    it("resolves regardless of endpoint order", () => {
      expect(resolveRange(ids, "r4", "r2")?.members).toEqual(["r2", "r3", "r4"]);
    });

    it("returns null when an endpoint is not in the list", () => {
      expect(resolveRange(ids, "r2", "nope")).toBeNull();
    });
  });

  describe("rangeLabel", () => {
    it("produces a 1-based 'Turns X–Y' label for a multi-turn span", () => {
      expect(rangeLabel(ids, "r2", "r4")).toBe("Turns 2–4");
    });

    it("produces a single 'Turn X' label for a one-turn span", () => {
      expect(rangeLabel(ids, "r3", "r3")).toBe("Turn 3");
    });
  });

  describe("rangesOverlap", () => {
    it("is true for spans that share a member", () => {
      expect(rangesOverlap(ids, { startId: "r1", endId: "r3" }, { startId: "r2", endId: "r4" })).toBe(true);
    });

    it("is true for a nested span", () => {
      expect(rangesOverlap(ids, { startId: "r1", endId: "r4" }, { startId: "r2", endId: "r3" })).toBe(true);
    });

    it("is false for adjacent but non-overlapping spans", () => {
      expect(rangesOverlap(ids, { startId: "r1", endId: "r2" }, { startId: "r3", endId: "r4" })).toBe(false);
    });

    it("is false for disjoint spans", () => {
      expect(rangesOverlap(ids, { startId: "r1", endId: "r2" }, { startId: "r4", endId: "r5" })).toBe(false);
    });
  });

  describe("spansContaining", () => {
    it("returns every span whose range includes the turn (including overlaps)", () => {
      const spans = [
        { startId: "r1", endId: "r2" },
        { startId: "r2", endId: "r4" },
        { startId: "r5", endId: "r5" },
      ];

      expect(spansContaining(ids, spans, "r2")).toEqual([
        { startId: "r1", endId: "r2" },
        { startId: "r2", endId: "r4" },
      ]);
      expect(spansContaining(ids, spans, "r5")).toEqual([{ startId: "r5", endId: "r5" }]);
      expect(spansContaining(ids, spans, "r1")).toEqual([{ startId: "r1", endId: "r2" }]);
    });
  });
});
