import { describe, it, expect } from "vitest";
import { fingerprintTurn } from "./fingerprintTurn";
import type { ExplainTurnInput } from "./types";

function turn(partial: Partial<ExplainTurnInput> = {}): ExplainTurnInput {
  return {
    prompt: "add a retry to the upload",
    answerText: "I added a retry loop to the executor.",
    actionCounts: {},
    files: [],
    commands: [],
    ...partial,
  };
}

describe("fingerprintTurn", () => {
  it("is stable for identical turn content", () => {
    expect(fingerprintTurn(turn())).toBe(fingerprintTurn(turn()));
  });

  it("changes when the prompt itself is edited", () => {
    expect(fingerprintTurn(turn({ prompt: "add a retry" }))).not.toBe(
      fingerprintTurn(turn({ prompt: "add a retry with exponential backoff" })),
    );
  });

  it("changes when the recorded response changes (turn re-run)", () => {
    expect(fingerprintTurn(turn({ answerText: "one" }))).not.toBe(fingerprintTurn(turn({ answerText: "two" })));
  });

  it("does NOT change when only later file/disk edits differ (post-prompt changes must not invalidate)", () => {
    const before = turn({ files: [{ basename: "up.ts", path: "/a/up.ts", kind: "modified", diffText: "- old\n+ new" }] });
    const afterMoreEdits = turn({
      files: [{ basename: "up.ts", path: "/a/up.ts", kind: "modified", diffText: "- old\n+ a totally different later edit" }],
    });
    expect(fingerprintTurn(before)).toBe(fingerprintTurn(afterMoreEdits));
  });
});
