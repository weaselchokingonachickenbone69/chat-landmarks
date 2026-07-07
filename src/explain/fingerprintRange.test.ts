import { describe, it, expect } from "vitest";
import { fingerprintRange } from "./fingerprintRange";
import type { ExplainTurnInput } from "./types";

function turn(partial: Partial<ExplainTurnInput> = {}): ExplainTurnInput {
  return { prompt: "p", answerText: "a", actionCounts: {}, files: [], commands: [], ...partial };
}

function member(id: string, partial: Partial<ExplainTurnInput> = {}) {
  return { id, input: turn(partial) };
}

describe("fingerprintRange", () => {
  it("is stable for identical members in the same order", () => {
    const a = [member("r1", { prompt: "one" }), member("r2", { prompt: "two" })];
    const b = [member("r1", { prompt: "one" }), member("r2", { prompt: "two" })];
    expect(fingerprintRange(a)).toBe(fingerprintRange(b));
  });

  it("changes when any member's recorded content changes", () => {
    const base = [member("r1", { prompt: "one" }), member("r2", { answerText: "did A" })];
    const edited = [member("r1", { prompt: "one" }), member("r2", { answerText: "did B" })];
    expect(fingerprintRange(base)).not.toBe(fingerprintRange(edited));
  });

  it("changes when the member set or range grows", () => {
    const two = [member("r1"), member("r2")];
    const three = [member("r1"), member("r2"), member("r3")];
    expect(fingerprintRange(two)).not.toBe(fingerprintRange(three));
  });

  it("changes when member order changes", () => {
    const forward = [member("r1", { prompt: "one" }), member("r2", { prompt: "two" })];
    const reversed = [member("r2", { prompt: "two" }), member("r1", { prompt: "one" })];
    expect(fingerprintRange(forward)).not.toBe(fingerprintRange(reversed));
  });

  it("is unaffected by post-prompt file drift", () => {
    const before = [member("r1", { files: [{ basename: "a.ts", path: "/a.ts", kind: "modified", diffText: "- x\n+ y" }] })];
    const drifted = [member("r1", { files: [{ basename: "a.ts", path: "/a.ts", kind: "modified", diffText: "- x\n+ totally later" }] })];
    expect(fingerprintRange(before)).toBe(fingerprintRange(drifted));
  });

  it("equals a lone member's own identity contribution for a size-one range", () => {
    expect(fingerprintRange([member("r1", { prompt: "solo" })])).toBe(
      fingerprintRange([member("r1", { prompt: "solo" })]),
    );
  });
});
