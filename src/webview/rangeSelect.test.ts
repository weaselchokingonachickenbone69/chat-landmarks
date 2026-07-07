import { describe, it, expect } from "vitest";
import { rangeSelect } from "./rangeSelect";

const ids = ["r1", "r2", "r3", "r4", "r5"];

describe("rangeSelect", () => {
  it("selects the contiguous range when the target is after the anchor", () => {
    expect(rangeSelect(ids, "r2", "r4")).toEqual(["r2", "r3", "r4"]);
  });

  it("selects the same range when the target is before the anchor", () => {
    expect(rangeSelect(ids, "r4", "r2")).toEqual(["r2", "r3", "r4"]);
  });

  it("returns a single id when anchor and target are the same", () => {
    expect(rangeSelect(ids, "r3", "r3")).toEqual(["r3"]);
  });

  it("returns [] when either id is not in the list", () => {
    expect(rangeSelect(ids, "r2", "nope")).toEqual([]);
    expect(rangeSelect(ids, "nope", "r2")).toEqual([]);
  });
});
