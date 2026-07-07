import { describe, it, expect } from "vitest";
import { buildExplainContext, buildRangeExplainContext } from "./buildExplainContext";
import { RANGE_INSTRUCTIONS } from "./promptTemplate";
import type { ExplainTurnInput } from "./types";

const wordCount = (text: string): number => (text.trim() ? text.trim().split(/\s+/).length : 0);

function turn(partial: Partial<ExplainTurnInput> = {}): ExplainTurnInput {
  return { prompt: "p", answerText: "a", actionCounts: {}, files: [], commands: [], ...partial };
}

describe("buildRangeExplainContext", () => {
  it("assembles a single ordered user message with the range instructions and every prompt in order", async () => {
    const messages = await buildRangeExplainContext(
      [turn({ prompt: "first prompt" }), turn({ prompt: "second prompt" })],
      { tokenBudget: 1000, countTokens: wordCount, netFiles: [] },
    );

    expect(messages).toHaveLength(1);
    const text = messages[0]!.content;
    expect(text.startsWith(RANGE_INSTRUCTIONS.slice(0, 20))).toBe(true);
    expect(text.indexOf("first prompt")).toBeLessThan(text.indexOf("second prompt"));
  });

  it("produces the exact single-turn result for a size-one range", async () => {
    const only = turn({
      prompt: "add a retry",
      answerText: "added a retry loop",
      files: [{ basename: "up.ts", path: "/a/up.ts", kind: "modified", diffText: "- old\n+ new" }],
      commands: [{ command: "npm test" }],
    });
    const opts = { tokenBudget: 1000, countTokens: wordCount };

    const single = await buildExplainContext(only, opts);
    const range = await buildRangeExplainContext([only], { ...opts, netFiles: only.files });

    expect(range).toEqual(single);
  });

  it("renders the net code changes once and the per-turn steps in order", async () => {
    const messages = await buildRangeExplainContext(
      [
        turn({ prompt: "p1", answerText: "did the first thing", actionCounts: { edited: 2 } }),
        turn({ prompt: "p2", answerText: "did the second thing" }),
      ],
      {
        tokenBudget: 100000,
        countTokens: wordCount,
        netFiles: [{ basename: "net.ts", path: "/net.ts", kind: "modified", diffText: "- a\n+ b" }],
      },
    );

    const text = messages[0]!.content;
    expect(text).toContain("## Net code changes");
    expect(text).toContain("net.ts");
    expect(text).toContain("## What Copilot did, step by step");
    expect(text).toContain("### Turn 1");
    expect(text).toContain("### Turn 2");
    expect(text).toContain("edited 2");
    expect(text.indexOf("did the first thing")).toBeLessThan(text.indexOf("did the second thing"));
  });

  it("drops lowest-priority content first (commands) while keeping instructions and all prompts", async () => {
    const messages = await buildRangeExplainContext(
      [
        turn({ prompt: "keep prompt one", answerText: "short" }),
        turn({ prompt: "keep prompt two", answerText: "short", commands: [{ command: "some-very-long-command with many words here" }] }),
      ],
      { tokenBudget: wordCount(RANGE_INSTRUCTIONS) + 30, countTokens: wordCount, netFiles: [] },
    );

    const text = messages[0]!.content;
    expect(text).toContain("keep prompt one");
    expect(text).toContain("keep prompt two");
    expect(text).not.toContain("some-very-long-command");
    expect(text).toContain("omitted");
  });

  it("uses injected instructions when provided for a multi-member range", async () => {
    const custom = "CUSTOM RANGE INSTRUCTIONS FROM SETTINGS";
    const messages = await buildRangeExplainContext(
      [turn({ prompt: "first prompt" }), turn({ prompt: "second prompt" })],
      { tokenBudget: 1000, countTokens: wordCount, netFiles: [], instructions: custom },
    );
    expect(messages[0]!.content.startsWith(custom)).toBe(true);
    expect(messages[0]!.content).not.toContain(RANGE_INSTRUCTIONS.slice(0, 20));
  });
});
