import type { Session, AnswerSegment, AnswerRef, Turn } from "../transcript/types";
import { renderMarkdown, renderMarkdownInline, escapeHtml } from "./markdown";
import { fileIconHtml } from "./fileIcons";
import type { TocModel } from "./tocViewModel";

export interface TurnVM {
  id: string;
  number: number;
  promptText: string;
  answerHtml: string;
  hasAnswer: boolean;
  detailHtml: string;
  bookmarked: boolean;
  label: string | null;
  searchText: string;
  hidden: boolean;
  changedCode: boolean;
  changedFileCount: number;
  /** True for the last turn while Copilot is still writing its answer (Explain disabled until settled). */
  inProgress: boolean;
  /** True when a saved explanation exists for this turn (host-annotated after build). */
  hasExplanation: boolean;
}

export interface ViewModel {
  sessionId: string;
  title: string;
  turns: TurnVM[];
  query: string;
  notice: { kind: string } | null;
  diagnostics: string[];
  /** Table-of-Contents model (Saved zone + all-turns rows) for the left navigation pane. */
  toc?: TocModel;
}

export interface BookmarkView {
  description: string | null;
}

export function buildViewModel(
  session: Session,
  bookmarksByTurnId: Map<string, BookmarkView>,
  codeFileCounts?: Map<string, number>,
): ViewModel {
  return {
    sessionId: session.sessionId,
    title: session.title,
    query: "",
    notice: null,
    diagnostics: [],
    turns: session.turns.map((turn, index) => {
      const bookmark = bookmarksByTurnId.get(turn.id);
      const answerHtml = renderAnswer(turn.answer);
      const label = bookmark?.description ?? null;
      const timelineCount = codeFileCounts?.get(turn.id) ?? 0;
      const changedFileCount = timelineCount || turn.filesChanged.length;
      const isLast = index === session.turns.length - 1;
      return {
        id: turn.id,
        number: index + 1,
        promptText: turn.prompt,
        answerHtml,
        hasAnswer: answerHtml.length > 0,
        detailHtml: renderDetail(turn),
        bookmarked: bookmark !== undefined,
        label,
        searchText: [turn.prompt, answerText(turn.answer), label ?? ""].join(" \n "),
        hidden: false,
        changedCode: changedFileCount > 0,
        changedFileCount,
        // "Generating" spans the whole response: the newest turn until Copilot writes its result.
        inProgress: isLast && turn.complete !== true,
        hasExplanation: false,
      };
    }),
  };
}

/** The subtle detail line shown only when a turn is expanded: time · model · mode · files. */
function renderDetail(turn: Turn): string {
  const bits: string[] = [];
  const time = formatTime(turn.timestamp);
  if (time) bits.push(escapeHtml(time));
  const model = shortModel(turn.modelId);
  if (model) bits.push(escapeHtml(model));
  if (turn.mode) bits.push(escapeHtml(turn.mode));
  if (turn.filesChanged.length > 0) {
    const names = turn.filesChanged.map(basename).slice(0, 3).join(", ");
    const extra = turn.filesChanged.length > 3 ? ` +${turn.filesChanged.length - 3}` : "";
    bits.push(`&#9998; ${escapeHtml(names)}${extra}`);
  }
  return bits.length ? bits.join(' <span class="dot">&middot;</span> ') : "";
}

function formatTime(ts: number): string {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
}

function shortModel(modelId: string): string {
  if (!modelId) return "";
  const slash = modelId.lastIndexOf("/");
  return slash >= 0 ? modelId.slice(slash + 1) : modelId;
}

function basename(p: string): string {
  const cleaned = p.replace(/[\\/]+$/, "");
  const idx = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}

function answerText(segments: AnswerSegment[]): string {
  return segments
    .map((s) => {
      if (s.kind === "tool") return s.title;
      if (s.kind === "fileaction") return `${s.verb} ${s.label}`;
      if (s.kind === "markdown") return refPlaceholdersToLabels(s.text, s.refs);
      if (s.kind === "followup") return s.label;
      return s.text;
    })
    .join(" ");
}

/** Renders the ordered segments, grouping consecutive read/edit fileactions into collapsible sections. */
function renderAnswer(segments: AnswerSegment[]): string {
  const out: string[] = [];
  let i = 0;
  while (i < segments.length) {
    const seg = segments[i]!;
    if (seg.kind === "fileaction") {
      const action = seg.action;
      const run: Extract<AnswerSegment, { kind: "fileaction" }>[] = [];
      while (i < segments.length && segments[i]!.kind === "fileaction" && (segments[i] as any).action === action) {
        run.push(segments[i] as any);
        i++;
      }
      out.push(renderFileActionGroup(action, run));
      continue;
    }
    out.push(renderSegment(seg));
    i++;
  }
  return out.join("\n");
}

function renderSegment(segment: AnswerSegment): string {
  if (segment.kind === "markdown") {
    return `<div class="md">${renderRefMarkdown(segment.text, segment.refs)}</div>`;
  }
  if (segment.kind === "reasoning") {
    return `<details class="reasoning"><summary>Show reasoning</summary><div class="reasoning-body">${escapeHtml(
      segment.text,
    ).replace(/\n/g, "<br />")}</div></details>`;
  }
  if (segment.kind === "fileaction") {
    return `<div class="fa-solo">${fileActionRow(segment)}</div>`;
  }
  if (segment.kind === "followup") {
    return `<div class="followup"><span class="fu-ico" aria-hidden="true">&#8627;</span><span class="fu-label">${renderInlineWithPills(
      segment.label,
    )}</span></div>`;
  }
  return renderTool(segment);
}

/** A read/edit group: single action → one row; multiple → a collapsible "Reviewed/Updated N files". */
function renderFileActionGroup(
  action: "read" | "edit",
  run: Extract<AnswerSegment, { kind: "fileaction" }>[],
): string {
  const rows = run.map(fileActionRow).join("");
  if (run.length === 1) return `<div class="fa-solo">${rows}</div>`;
  const header = action === "read" ? `Reviewed ${run.length} files` : `Updated ${run.length} files`;
  return `<details class="fa-group"><summary class="fa-head">${header}<span class="fa-caret">&#9656;</span></summary><div class="fa-rows">${rows}</div></details>`;
}

function fileActionRow(fa: Extract<AnswerSegment, { kind: "fileaction" }>): string {
  const icon = fa.action === "read" ? bookGlyph() : pencilGlyph();
  return `<div class="fa-row"><span class="fa-ico">${icon}</span><span class="fa-verb">${escapeHtml(
    fa.verb,
  )}</span>${filePill(fa.uri, fa.label, false)}</div>`;
}

/** Renders a non-file tool as a Copilot-style row; expandable when it carries detail. */
function renderTool(segment: Extract<AnswerSegment, { kind: "tool" }>): string {
  const icon = `<span class="tool-ico tool-ico-${segment.icon}">${toolGlyph(segment.icon)}</span>`;
  const head = `${icon}<span class="tool-title">${renderInlineWithPills(segment.title)}</span>`;
  if (segment.detail) {
    const body = segment.detailLang
      ? `<pre class="tool-pre"><code class="language-${escapeHtml(segment.detailLang)}">${escapeHtml(
          segment.detail,
        )}</code></pre>`
      : `<div class="md">${renderRefMarkdown(segment.detail, [])}</div>`;
    return `<details class="tool-item"><summary class="tool-sum">${head}<span class="tool-caret">&#9656;</span></summary><div class="tool-body">${body}</div></details>`;
  }
  return `<div class="tool-item tool-flat"><span class="tool-sum">${head}</span></div>`;
}

/** Renders a merged markdown block, replacing reference placeholders and inline file links with pills. */
function renderRefMarkdown(text: string, refs: AnswerRef[]): string {
  const collected: AnswerRef[] = [...refs];
  const withInline = extractInlineFileLinks(text, collected);
  let html = renderMarkdown(withInline);
  html = replaceRefPlaceholders(html, collected);
  return html;
}

/** Renders a short inline string (tool title), turning inline file links into pills. */
function renderInlineWithPills(text: string): string {
  const collected: AnswerRef[] = [];
  const withInline = extractInlineFileLinks(text, collected);
  let html = renderMarkdownInline(withInline);
  html = replaceRefPlaceholders(html, collected);
  return html;
}

const REF_OPEN = "\uE000";
const REF_CLOSE = "\uE001";

/** Turns `[label](file:uri)` markdown links into placeholders backed by `collected` refs. */
function extractInlineFileLinks(text: string, collected: AnswerRef[]): string {
  return text.replace(/\[([^\]]*)\]\((file:[^)\s]+)\)/g, (_m, label: string, uri: string) => {
    const id = collected.length;
    collected.push({ id, uri, label: (label || "").trim() || basenameOfUri(uri), symbol: false });
    return REF_OPEN + id + REF_CLOSE;
  });
}

function replaceRefPlaceholders(html: string, refs: AnswerRef[]): string {
  return html.replace(new RegExp(REF_OPEN + "(\\d+)" + REF_CLOSE, "g"), (_m, idStr: string) => {
    const ref = refs[Number(idStr)];
    if (!ref) return "";
    return filePill(ref.uri, ref.label, ref.symbol);
  });
}

function refPlaceholdersToLabels(text: string, refs: AnswerRef[]): string {
  return text.replace(new RegExp(REF_OPEN + "(\\d+)" + REF_CLOSE, "g"), (_m, idStr: string) => {
    const ref = refs[Number(idStr)];
    return ref ? ref.label : "";
  });
}

/** A Copilot-style clickable file/symbol pill; opens the file read-only on click. */
function filePill(uri: string, label: string, symbol: boolean): string {
  const safeUri = escapeHtml(uri);
  const text = escapeHtml(label || basenameOfUri(uri));
  const iconHtml = symbol
    ? `<span class="file-pill-ico">${symbolGlyph()}</span>`
    : fileIconHtml(uri || label);
  const cls = symbol ? "file-pill sym-pill" : "file-pill";
  const open = uri ? ` data-openfile="${safeUri}"` : "";
  return `<span class="${cls}"${open} data-tip="Open ${text}">${iconHtml}${text}</span>`;
}

function basenameOfUri(uri: string): string {
  const noQuery = uri.split(/[?#]/)[0] ?? uri;
  const clean = noQuery.replace(/[/\\]+$/, "");
  const idx = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

function toolGlyph(icon: string): string {
  switch (icon) {
    case "read":
      return bookGlyph();
    case "edit":
      return pencilGlyph();
    case "run":
      return svg('<rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M4.5 6l2 1.6-2 1.6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 9.5h3.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>');
    case "search":
      return svg('<circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>');
    case "web":
      return svg('<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12" fill="none" stroke="currentColor" stroke-width="1.1"/>');
    case "check":
      return svg('<path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>');
    default:
      return svg('<circle cx="8" cy="8" r="2" fill="currentColor"/><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.1"/>');
  }
}

function bookGlyph(): string {
  return svg('<path d="M8 3.5C6.5 2.5 4 2.5 2.5 3v9C4 11.5 6.5 11.5 8 12.5M8 3.5c1.5-1 4-1 5.5-.5v9c-1.5-.5-4-.5-5.5.5M8 3.5v9" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>');
}

function pencilGlyph(): string {
  return svg('<path d="M11 2l3 3-7 7-4 1 1-4z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>');
}

function symbolGlyph(): string {
  return svg('<rect x="2.5" y="2.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M6 10V6l2 2 2-2v4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>');
}

function svg(inner: string): string {
  return `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">${inner}</svg>`;
}
