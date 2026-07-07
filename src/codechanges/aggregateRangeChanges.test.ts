import { describe, it, expect } from "vitest";
import { aggregateRangeChanges } from "./aggregateRangeChanges";
import type { FileChange } from "./types";

function fc(over: Partial<FileChange> & { uri: string }): FileChange {
  return {
    path: over.uri,
    basename: over.uri.split("/").pop() || over.uri,
    kind: "modified",
    before: "",
    after: "",
    ...over,
  };
}

describe("aggregateRangeChanges", () => {
  it("passes a file touched once through unchanged", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "a.ts", kind: "modified", before: "one", after: "two" })],
    ]);

    expect(net).toEqual([
      fc({ uri: "a.ts", kind: "modified", before: "one", after: "two" }),
    ]);
  });

  it("unions files across members with before=first-touch, after=last-touch", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "a.ts", before: "a0", after: "a1" })],
      [fc({ uri: "b.ts", before: "b0", after: "b1" }), fc({ uri: "a.ts", before: "a1", after: "a2" })],
    ]);

    expect(net).toEqual([
      fc({ uri: "a.ts", before: "a0", after: "a2" }),
      fc({ uri: "b.ts", before: "b0", after: "b1" }),
    ]);
  });

  it("collapses created-then-modified to a single created", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "a.ts", kind: "created", before: "", after: "v1" })],
      [fc({ uri: "a.ts", kind: "modified", before: "v1", after: "v2" })],
    ]);

    expect(net).toEqual([fc({ uri: "a.ts", kind: "created", before: "", after: "v2" })]);
  });

  it("omits a file created then deleted within the range", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "tmp.ts", kind: "created", before: "", after: "x" })],
      [fc({ uri: "tmp.ts", kind: "deleted", before: "x", after: "" })],
    ]);

    expect(net).toEqual([]);
  });

  it("collapses modified-then-deleted to a single deleted", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "a.ts", kind: "modified", before: "v0", after: "v1" })],
      [fc({ uri: "a.ts", kind: "deleted", before: "v1", after: "" })],
    ]);

    expect(net).toEqual([fc({ uri: "a.ts", kind: "deleted", before: "v0", after: "" })]);
  });

  it("treats deleted-then-recreated as a net modification (existed before and after)", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "a.ts", kind: "deleted", before: "orig", after: "" })],
      [fc({ uri: "a.ts", kind: "created", before: "", after: "reborn" })],
    ]);

    expect(net).toEqual([fc({ uri: "a.ts", kind: "modified", before: "orig", after: "reborn" })]);
  });

  it("omits a file modified back to its original content", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "a.ts", kind: "modified", before: "same", after: "changed" })],
      [fc({ uri: "a.ts", kind: "modified", before: "changed", after: "same" })],
    ]);

    expect(net).toEqual([]);
  });

  it("returns no entries for an empty range", () => {
    expect(aggregateRangeChanges([])).toEqual([]);
    expect(aggregateRangeChanges([[], []])).toEqual([]);
  });

  it("keeps a binary file's kind when it cannot be diffed", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "logo.png", kind: "modified", before: "old", after: "mid" })],
      [fc({ uri: "logo.png", kind: "binary", before: "mid", after: "new" })],
    ]);

    expect(net).toEqual([fc({ uri: "logo.png", kind: "binary", before: "old", after: "new" })]);
  });

  it("preserves a rename as a net change even when content is unchanged", () => {
    const net = aggregateRangeChanges([
      [fc({ uri: "b.ts", kind: "renamed", before: "same", after: "same", oldPath: "a.ts" })],
    ]);

    expect(net).toEqual([
      { uri: "b.ts", path: "b.ts", basename: "b.ts", kind: "renamed", before: "same", after: "same", oldPath: "a.ts" },
    ]);
  });
});
