import { describe, it, expect } from "vitest";
import { parseEditingSession } from "./parseEditingSession";

interface FileRef {
  external: string;
  path: string;
}
function ref(path: string): FileRef {
  return { external: `file://${path}`, path };
}

/** Build a minimal editing-session state.json body. */
function stateJson(opts: {
  version?: number;
  baselines?: [string, string][]; // ["<uri>::<requestId>", content]
  operations?: unknown[];
  entries?: unknown[];
  initial?: [string, string][];
}): string {
  return JSON.stringify({
    version: opts.version ?? 2,
    initialFileContents: opts.initial ?? [],
    timeline: {
      fileBaselines: (opts.baselines ?? []).map(([k, content]) => [k, { content }]),
      operations: opts.operations ?? [],
      checkpoints: [],
    },
    recentSnapshot: { entries: opts.entries ?? [] },
  });
}

function textEdit(uri: FileRef, requestId: string, epoch: number, edits: unknown[]): unknown {
  return { type: "textEdit", uri, requestId, epoch, edits };
}
function edit(sl: number, sc: number, el: number, ec: number, text: string) {
  return { range: { startLineNumber: sl, startColumn: sc, endLineNumber: el, endColumn: ec }, text };
}

describe("parseEditingSession", () => {
  it("reconstructs a single modified file's before/after for its turn", () => {
    const a = ref("/a.ts");
    const raw = stateJson({
      baselines: [[`${a.external}::req1`, "const a = 1;\n"]],
      operations: [textEdit(a, "req1", 1, [edit(1, 7, 1, 8, "b")])],
    });

    const timeline = parseEditingSession(raw);

    expect(timeline.changedRequestIds).toEqual(["req1"]);
    const changes = timeline.changesFor("req1");
    expect(changes).toHaveLength(1);
    expect(changes[0]?.kind).toBe("modified");
    expect(changes[0]?.basename).toBe("a.ts");
    expect(changes[0]?.before).toBe("const a = 1;\n");
    expect(changes[0]?.after).toBe("const b = 1;\n");
  });

  it("treats a create operation as a created file with empty before", () => {
    const a = ref("/new.ts");
    const raw = stateJson({
      operations: [
        { type: "create", uri: a, requestId: "req1", epoch: 1 },
        textEdit(a, "req1", 2, [edit(1, 1, 1, 1, "new content\n")]),
      ],
    });

    const changes = parseEditingSession(raw).changesFor("req1");
    expect(changes[0]?.kind).toBe("created");
    expect(changes[0]?.before).toBe("");
    expect(changes[0]?.after).toBe("new content\n");
  });

  it("treats a delete operation as a deleted file with empty after", () => {
    const a = ref("/gone.ts");
    const raw = stateJson({
      baselines: [[`${a.external}::req1`, "old content\n"]],
      operations: [{ type: "delete", uri: a, requestId: "req1", epoch: 1 }],
    });

    const changes = parseEditingSession(raw).changesFor("req1");
    expect(changes[0]?.kind).toBe("deleted");
    expect(changes[0]?.before).toBe("old content\n");
    expect(changes[0]?.after).toBe("");
  });

  it("groups multiple files changed by one turn", () => {
    const a = ref("/a.ts");
    const b = ref("/b.ts");
    const raw = stateJson({
      baselines: [
        [`${a.external}::req1`, "aaa\n"],
        [`${b.external}::req1`, "bbb\n"],
      ],
      operations: [
        textEdit(a, "req1", 1, [edit(1, 1, 1, 4, "AAA")]),
        textEdit(b, "req1", 2, [edit(1, 1, 1, 4, "BBB")]),
      ],
    });

    const timeline = parseEditingSession(raw);
    expect(timeline.summaryFor("req1")).toHaveLength(2);
    expect(timeline.changesFor("req1").map((c) => c.basename).sort()).toEqual(["a.ts", "b.ts"]);
  });

  it("isolates changes per turn and reports changed request ids in order", () => {
    const a = ref("/a.ts");
    const raw = stateJson({
      baselines: [
        [`${a.external}::req1`, "v1\n"],
        [`${a.external}::req2`, "v2\n"],
      ],
      operations: [
        textEdit(a, "req1", 1, [edit(1, 1, 1, 3, "V1")]),
        textEdit(a, "req2", 2, [edit(1, 1, 1, 3, "V2")]),
      ],
    });

    const timeline = parseEditingSession(raw);
    expect(timeline.changedRequestIds).toEqual(["req1", "req2"]);
    expect(timeline.changesFor("req2")[0]?.before).toBe("v2\n");
    expect(timeline.changesFor("req2")[0]?.after).toBe("V2\n");
  });

  it("provides a cheap summary with file kinds without reconstructing content", () => {
    const a = ref("/created.ts");
    const b = ref("/edited.ts");
    const raw = stateJson({
      baselines: [[`${b.external}::req1`, "x\n"]],
      operations: [
        { type: "create", uri: a, requestId: "req1", epoch: 1 },
        textEdit(b, "req1", 2, [edit(1, 1, 1, 2, "Y")]),
      ],
    });

    const summary = parseEditingSession(raw).summaryFor("req1");
    expect(summary.map((f) => f.kind).sort()).toEqual(["created", "modified"]);
  });

  it("degrades to an empty timeline on malformed JSON", () => {
    const timeline = parseEditingSession("not json {{{");
    expect(timeline.degraded).toBe(true);
    expect(timeline.changedRequestIds).toEqual([]);
  });

  it("degrades gracefully when the timeline structure is missing", () => {
    const timeline = parseEditingSession(JSON.stringify({ version: 99, somethingElse: true }));
    expect(timeline.changedRequestIds).toEqual([]);
    expect(timeline.changesFor("whatever")).toEqual([]);
  });
});
