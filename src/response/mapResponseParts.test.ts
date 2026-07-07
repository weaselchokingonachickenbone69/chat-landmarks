import { describe, it, expect } from "vitest";
import { mapResponseParts } from "./mapResponseParts";

describe("mapResponseParts", () => {
  it("maps a kindless markdown value part to a markdown segment", () => {
    const { segments } = mapResponseParts([{ value: "Here is the answer." }]);
    expect(segments).toEqual([{ kind: "markdown", text: "Here is the answer.", refs: [] }]);
  });

  it("maps a thinking part to a reasoning segment", () => {
    const { segments } = mapResponseParts([{ kind: "thinking", value: "Let me consider.", id: "t0" }]);
    expect(segments).toEqual([{ kind: "reasoning", text: "Let me consider." }]);
  });

  it("maps a readFile tool to a read fileaction with the file uri and basename", () => {
    const { segments } = mapResponseParts([
      {
        kind: "toolInvocationSerialized",
        pastTenseMessage: "Read [](file:///repo/src/app/storage.py)",
        toolId: "copilot_readFile",
      },
    ]);
    expect(segments).toEqual([
      { kind: "fileaction", action: "read", verb: "Read", uri: "file:///repo/src/app/storage.py", label: "storage.py" },
    ]);
  });

  it("maps a text edit group to an edit fileaction and records the changed file", () => {
    const { segments, filesChanged } = mapResponseParts([
      {
        kind: "textEditGroup",
        uri: { path: "/repo/src/app/main.py", external: "file:///repo/src/app/main.py" },
        edits: [],
      },
    ]);
    expect(segments).toEqual([
      { kind: "fileaction", action: "edit", verb: "Edited", uri: "file:///repo/src/app/main.py", label: "main.py" },
    ]);
    expect(filesChanged).toEqual(["/repo/src/app/main.py"]);
  });

  it("suppresses the edit-mechanism tool so edits are represented once (via textEditGroup)", () => {
    const { segments } = mapResponseParts([
      { kind: "toolInvocationSerialized", pastTenseMessage: "", toolId: "copilot_multiReplaceString" },
      { kind: "textEditGroup", uri: { external: "file:///a/main.py" }, edits: [] },
    ]);
    expect(segments).toEqual([
      { kind: "fileaction", action: "edit", verb: "Edited", uri: "file:///a/main.py", label: "main.py" },
    ]);
  });

  it("merges markdown split by inline references into ONE markdown block with refs (keeps a table intact)", () => {
    const { segments } = mapResponseParts([
      { value: "| # | File |\n| - | ---- |\n| 1 | " },
      { kind: "inlineReference", name: "backend/app/main.py#L22", inlineReference: { uri: { external: "file:///r/backend/app/main.py" } } },
      { value: " |\n| 2 | " },
      { kind: "inlineReference", inlineReference: { name: "delete_entry", location: { uri: { external: "file:///r/backend/app/routes/entries.py" } } } },
      { value: " |" },
    ]);
    expect(segments).toHaveLength(1);
    const seg = segments[0] as Extract<typeof segments[number], { kind: "markdown" }>;
    expect(seg.kind).toBe("markdown");
    expect(seg.refs).toEqual([
      { id: 0, uri: "file:///r/backend/app/main.py", label: "main.py:22", symbol: false },
      { id: 1, uri: "file:///r/backend/app/routes/entries.py", label: "delete_entry", symbol: true },
    ]);
    // both halves of the table are in one block, references replaced by placeholders in order
    expect(seg.text.indexOf("| # | File |")).toBeGreaterThanOrEqual(0);
    expect(seg.text.indexOf("| 2 |")).toBeGreaterThan(seg.text.indexOf("| 1 |"));
  });

  it("keeps a non-file tool as a tool segment with a terminal command detail", () => {
    const { segments } = mapResponseParts([
      {
        kind: "toolInvocationSerialized",
        pastTenseMessage: "Ran a command",
        toolId: "run_in_terminal",
        toolSpecificData: { kind: "terminal", commandLine: { original: "npm test" }, language: "sh" },
      },
    ]);
    expect(segments).toEqual([
      { kind: "tool", icon: "run", title: "Ran a command", detail: "npm test", detailLang: "sh" },
    ]);
  });

  it("suppresses noise part-kinds", () => {
    const { segments, filesChanged } = mapResponseParts([
      { kind: "mcpServersStarting" },
      { kind: "undoStop", id: "u1" },
      { kind: "codeblockUri", uri: { path: "/x" } },
      { kind: "progressMessage" },
      { value: "\n```\n\n```\n" },
    ]);
    expect(segments).toEqual([]);
    expect(filesChanged).toEqual([]);
  });

  it("preserves order across mixed parts (reads, reasoning, edits)", () => {
    const { segments } = mapResponseParts([
      { value: "Planning." },
      { kind: "toolInvocationSerialized", pastTenseMessage: "Read [](file:///a/x.ts)", toolId: "copilot_readFile" },
      { kind: "thinking", value: "hmm" },
      { kind: "textEditGroup", uri: { external: "file:///a/x.ts" }, edits: [] },
    ]);
    expect(segments.map((s) => s.kind)).toEqual(["markdown", "fileaction", "reasoning", "fileaction"]);
  });
});
