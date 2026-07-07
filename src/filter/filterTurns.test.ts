import { describe, it, expect } from "vitest";
import { matchingIds } from "./filterTurns";

const turns = [
  { id: "a", text: "add jwt auth to login", bookmarked: true },
  { id: "b", text: "fix the css layout bug", bookmarked: false },
  { id: "c", text: "refactor AUTH module", bookmarked: false },
];

describe("matchingIds", () => {
  it("includes every turn when criteria are empty", () => {
    const ids = matchingIds(turns, { query: "", bookmarkedOnly: false });
    expect([...ids]).toEqual(["a", "b", "c"]);
  });

  it("filters by case-insensitive substring", () => {
    const ids = matchingIds(turns, { query: "auth", bookmarkedOnly: false });
    expect([...ids]).toEqual(["a", "c"]);
  });

  it("filters to bookmarked-only turns", () => {
    const ids = matchingIds(turns, { query: "", bookmarkedOnly: true });
    expect([...ids]).toEqual(["a"]);
  });

  it("composes query AND bookmarked-only", () => {
    const ids = matchingIds(turns, { query: "auth", bookmarkedOnly: true });
    expect([...ids]).toEqual(["a"]);
  });

  it("treats a whitespace-only query as no query", () => {
    const ids = matchingIds(turns, { query: "   ", bookmarkedOnly: false });
    expect([...ids]).toEqual(["a", "b", "c"]);
  });
});
