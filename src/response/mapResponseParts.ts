import type { AnswerSegment, AnswerRef, ToolIcon } from "../transcript/types";

export interface MappedResponse {
  segments: AnswerSegment[];
  filesChanged: string[];
}

/** Placeholder markers (private-use unicode) wrapping a reference id inside merged markdown. */
const REF_OPEN = "\uE000";
const REF_CLOSE = "\uE001";

export function mapResponseParts(parts: unknown): MappedResponse {
  const segments: AnswerSegment[] = [];
  const filesChanged: string[] = [];

  if (!Array.isArray(parts)) return { segments, filesChanged };

  // Buffer for merging consecutive markdown + inline-reference parts into ONE markdown block,
  // so tables/prose split across many parts render as a single document with inline pills.
  let mdBuf = "";
  let refs: AnswerRef[] = [];

  const flushMarkdown = (): void => {
    const bare = mdBuf.replace(/`/g, "").trim();
    if (bare.length > 0 || refs.length > 0) {
      segments.push({ kind: "markdown", text: mdBuf, refs });
    }
    mdBuf = "";
    refs = [];
  };

  for (const part of parts) {
    const text = markdownText(part);
    if (text !== null) {
      mdBuf += stripMarkers(text);
      continue;
    }

    const p = part as any;

    if (p?.kind === "inlineReference") {
      const info = refInfo(p);
      const id = refs.length;
      refs.push({ id, uri: info.uri, label: info.label, symbol: info.symbol });
      mdBuf += REF_OPEN + id + REF_CLOSE;
      continue;
    }

    // Any other part kind ends the current markdown block.
    const reasoning = reasoningText(p);
    if (reasoning !== null) {
      flushMarkdown();
      segments.push({ kind: "reasoning", text: reasoning });
      continue;
    }

    if (p?.kind === "textEditGroup") {
      flushMarkdown();
      const filePath = uriPath(p.uri);
      if (filePath && !filesChanged.includes(filePath)) filesChanged.push(filePath);
      const uri = uriString(p.uri);
      segments.push({ kind: "fileaction", action: "edit", verb: "Edited", uri, label: basename(filePath) || basenameOfUri(uri) });
      continue;
    }

    if (p?.kind === "toolInvocationSerialized") {
      const fileAction = toolFileAction(p);
      if (fileAction) {
        flushMarkdown();
        segments.push(fileAction);
        continue;
      }
      if (isSuppressedTool(p)) continue; // edit-mechanism tools / empty noise (edits shown via textEditGroup)
      flushMarkdown();
      const { detail, detailLang } = toolDetail(p);
      segments.push({
        kind: "tool",
        icon: iconForTool(p.toolId, p.toolSpecificData?.kind),
        title: toolTitle(p),
        detail,
        detailLang,
      });
      continue;
    }

    // everything else (undoStop, codeblockUri, mcpServersStarting, progress…) is suppressed
  }

  flushMarkdown();
  return { segments, filesChanged };
}

function stripMarkers(s: string): string {
  return s.split(REF_OPEN).join("").split(REF_CLOSE).join("");
}

/** Reads a file or code-symbol reference into a common shape. */
function refInfo(part: any): { uri: string; label: string; symbol: boolean } {
  const ir = part?.inlineReference;
  if (ir && ir.uri) {
    return { uri: uriString(ir.uri), label: niceRefLabel(part.name || basename(uriPath(ir.uri))), symbol: false };
  }
  if (ir && ir.location && ir.location.uri) {
    return { uri: uriString(ir.location.uri), label: ir.name || "symbol", symbol: true };
  }
  return { uri: uriString(ir), label: part.name || "reference", symbol: false };
}

/** "backend/app/main.py#L22" -> "main.py:22"; "stats.py#L12-L15" -> "stats.py:12-15". */
function niceRefLabel(name: string): string {
  const hash = name.indexOf("#");
  const base = basename(hash >= 0 ? name.slice(0, hash) : name);
  if (hash < 0) return base;
  const suffix = name.slice(hash).replace(/[#L]/g, "");
  return suffix ? `${base}:${suffix}` : base;
}

/** If a tool invocation represents a single file read/edit, returns a fileaction segment. */
function toolFileAction(part: any): AnswerSegment | null {
  const id = typeof part?.toolId === "string" ? part.toolId.toLowerCase() : "";
  const isRead = id.includes("readfile") || id.includes("listdirectory");
  if (!isRead) return null;
  const link = parseFileLink(toolTitle(part));
  if (!link) return null;
  return { kind: "fileaction", action: "read", verb: "Read", uri: link.uri, label: link.label || basenameOfUri(link.uri) };
}

/** Extracts a single `[label](file:uri)` markdown link from a string. */
function parseFileLink(text: string): { label: string; uri: string } | null {
  const m = /\[([^\]]*)\]\((file:[^)]+)\)/.exec(text);
  if (!m) return null;
  return { label: (m[1] || "").trim(), uri: m[2]! };
}

/** Edit-mechanism tools (their result is shown via textEditGroup) and empty/no-op rows are suppressed. */
function isSuppressedTool(part: any): boolean {
  const id = typeof part?.toolId === "string" ? part.toolId.toLowerCase() : "";
  if (/replace|applypatch|createfile|insertedit|edit/.test(id)) return true;
  const { detail } = toolDetail(part);
  return toolTitle(part).trim().length === 0 && !detail;
}

function uriPath(uri: any): string {
  if (uri == null) return "";
  if (typeof uri === "string") return uri;
  return uri.path || uri.fsPath || "";
}

/** A best-effort `file://` URI string for a Copilot uri object (prefers its `external` form). */
function uriString(uri: any): string {
  if (uri == null) return "";
  if (typeof uri === "string") return uri;
  if (typeof uri.external === "string" && uri.external.length > 0) return uri.external;
  const p = uri.path || uri.fsPath || "";
  if (!p) return "";
  return "file://" + (p.startsWith("/") ? p : "/" + p);
}

function basename(p: string): string {
  const cleaned = p.replace(/[\\/]+$/, "");
  const idx = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}

function basenameOfUri(uri: string): string {
  const noQuery = uri.split(/[?#]/)[0] ?? uri;
  return basename(noQuery);
}

function toolTitle(part: any): string {
  return (
    coerceText(part.pastTenseMessage) ||
    coerceText(part.invocationMessage) ||
    coerceText(part.generatedTitle) ||
    ""
  );
}

/** Extracts an expandable detail body (and its language for code) from a tool's specific data. */
function toolDetail(part: any): { detail: string | null; detailLang: string | null } {
  const data = part?.toolSpecificData;
  if (!data) return { detail: null, detailLang: null };

  if (data.kind === "terminal") {
    const cmd =
      coerceText(data.commandLine?.original) ||
      coerceText(data.commandLine?.toolEdited) ||
      coerceText(data.commandLine);
    if (cmd) {
      return { detail: cmd, detailLang: typeof data.language === "string" && data.language ? data.language : "bash" };
    }
  }

  if (data.kind === "subagent") {
    const body = coerceText(data.result) || coerceText(data.prompt);
    if (body) return { detail: body, detailLang: null };
  }

  return { detail: null, detailLang: null };
}

/** Copilot sometimes wraps short strings as `{ value: "..." }`; accept either. */
function coerceText(value: any): string {
  if (typeof value === "string") return value;
  if (value && typeof value.value === "string") return value.value;
  return "";
}

/** Chooses an icon category from a tool id (and optional data kind). */
function iconForTool(toolId: unknown, dataKind?: string): ToolIcon {
  const id = typeof toolId === "string" ? toolId.toLowerCase() : "";
  if (dataKind === "terminal" || id.includes("terminal")) return "run";
  if (id.includes("find") || id.includes("search") || id.includes("usages") || id.includes("grep")) return "search";
  if (id.includes("fetch") || id.includes("web")) return "web";
  if (id.includes("error")) return "check";
  if (id.includes("read") || id.includes("listdirectory") || id.includes("getchanged") || id.includes("memory")) return "read";
  return "tool";
}

/** Returns the reasoning text of a non-empty `thinking` part, or null. */
function reasoningText(part: any): string | null {
  if (part?.kind !== "thinking") return null;
  if (typeof part.value === "string" && part.value.length > 0) return part.value;
  return null;
}

/** Returns the markdown string of a prose part, or null if this part isn't prose. */
function markdownText(part: any): string | null {
  if (part == null || part.kind !== undefined) return null;
  const value = part.value;
  if (typeof value === "string") return value;
  if (value && typeof value.value === "string") return value.value;
  return null;
}
