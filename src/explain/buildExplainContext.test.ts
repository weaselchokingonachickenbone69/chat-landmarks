import { describe, it, expect } from "vitest";
import { buildExplainContext } from "./buildExplainContext";
import { EXPLAIN_INSTRUCTIONS } from "./promptTemplate";
import type { ExplainTurnInput } from "./types";

/** A simple word-count token counter for tests. */
const wordCount = (text: string): number => (text.trim() ? text.trim().split(/\s+/).length : 0);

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

describe("buildExplainContext", () => {
  it("returns a single user message containing the prompt", async () => {
    const messages = await buildExplainContext(turn(), { tokenBudget: 1000, countTokens: wordCount });

    expect(messages).toHaveLength(1);
    expect(messages[0]!.role).toBe("user");
    expect(messages[0]!.content).toContain("add a retry to the upload");
  });

  it("includes the answer, code diffs, and commands when they fit the budget", async () => {
    const messages = await buildExplainContext(
      turn({
        files: [{ basename: "up.ts", path: "/a/up.ts", kind: "modified", diffText: "- old\n+ new" }],
        commands: [{ command: "npm test", output: "ok" }],
      }),
      { tokenBudget: 1000, countTokens: wordCount },
    );

    const text = messages[0]!.content;
    expect(text).toContain("I added a retry loop to the executor.");
    expect(text).toContain("up.ts");
    expect(text).toContain("+ new");
    expect(text).toContain("npm test");
  });

  it("drops the lowest-priority content (commands) first when over budget, keeping the prompt", async () => {
    const messages = await buildExplainContext(
      turn({
        answerText: "short answer",
        files: [{ basename: "up.ts", path: "/a/up.ts", kind: "modified", diffText: "- old\n+ new" }],
        commands: [{ command: "npm run some-very-long-command that has many words in it" }],
      }),
      // Budget large enough for prompt + diff + answer, but not the commands block.
      { tokenBudget: wordCount(EXPLAIN_INSTRUCTIONS) + 40, countTokens: wordCount },
    );

    const text = messages[0]!.content;
    expect(text).toContain("add a retry to the upload"); // prompt survives
    expect(text).not.toContain("some-very-long-command"); // commands dropped
    expect(text).toContain("omitted"); // trim note present
  });

  it("caps a huge per-file diff and notes the representative slice", async () => {
    const bigDiff = Array.from({ length: 200 }, (_, i) => `+ line ${i}`).join("\n");
    const messages = await buildExplainContext(
      turn({ files: [{ basename: "big.ts", path: "/a/big.ts", kind: "modified", diffText: bigDiff }] }),
      { tokenBudget: 100000, countTokens: wordCount, perFileDiffLineCap: 10 },
    );

    const text = messages[0]!.content;
    expect(text).toContain("+ line 0");
    expect(text).not.toContain("+ line 50");
    expect(text).toContain("representative slice");
  });

  it("omits empty sections for a pure-conversation turn", async () => {
    const messages = await buildExplainContext(
      turn({ prompt: "what is a monad?", answerText: "A monad is...", files: [], commands: [] }),
      { tokenBudget: 1000, countTokens: wordCount },
    );

    const text = messages[0]!.content;
    expect(text).not.toContain("## Code changes");
    expect(text).not.toContain("## Terminal commands");
    expect(text).toContain("what is a monad?");
  });

  it("collapses tool/file-action noise into counts", async () => {
    const messages = await buildExplainContext(
      turn({ actionCounts: { read: 10, edited: 5 } }),
      { tokenBudget: 1000, countTokens: wordCount },
    );

    const text = messages[0]!.content;
    expect(text).toContain("read 10");
    expect(text).toContain("edited 5");
  });

  it("leads with the explain instructions (kept even under a tight budget)", async () => {
    const messages = await buildExplainContext(turn(), { tokenBudget: 5, countTokens: wordCount });
    // Instructions always survive as the highest-priority content.
    expect(messages[0]!.content.startsWith(EXPLAIN_INSTRUCTIONS.slice(0, 20))).toBe(true);
    expect(messages[0]!.content).toContain("one-sentence summary");
  });

  it("uses injected instructions when provided, else defaults to the template constant", async () => {
    const custom = "CUSTOM INSTRUCTIONS FROM SETTINGS";
    const injected = await buildExplainContext(turn(), {
      tokenBudget: 1000,
      countTokens: wordCount,
      instructions: custom,
    });
    expect(injected[0]!.content.startsWith(custom)).toBe(true);
    expect(injected[0]!.content).not.toContain(EXPLAIN_INSTRUCTIONS.slice(0, 20));

    const fallback = await buildExplainContext(turn(), { tokenBudget: 1000, countTokens: wordCount });
    expect(fallback[0]!.content.startsWith(EXPLAIN_INSTRUCTIONS.slice(0, 20))).toBe(true);
  });
});
