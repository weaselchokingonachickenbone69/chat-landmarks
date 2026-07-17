/** Returns the browser-side client script that renders the view model and posts actions back. */
export function clientScript(): string {
  return String.raw`
const vscode = acquireVsCodeApi();
let model = { sessionId: "", title: "", turns: [], query: "", notice: null, diagnostics: [] };
let prefs = { railOpen: false, railWidth: 260 };
const expanded = new Set();
let lastCount = 0;
let loading = true;              // true until the first session render arrives (or while switching)
let currentSessionId = null;     // to tell a session SWITCH apart from new turns in the same session
const clampShown = new Set();    // clampIds ("p:"/"a:" + turnId) the user chose to fully expand

/* ---- code-changes (v2) lazy state ---- */
const ccOpen = new Set();      // turnIds whose "changed files" dropdown is revealed
const ccCache = {};            // turnId -> { loading } | { files: [...] }
const fileDiffOpen = new Set();// "turnId::uri" rows whose inline compact-diff card is expanded
const fileDiffCache = {};      // "turnId::uri" -> { loading } | { diff }
let reflection = null;         // { turnId } | null

/* ---- explain (v3) client state ---- */
const explainState = {};       // turnId -> { status:'streaming'|'done'|'error', text, html, partial, stale, error }
const explainCollapsed = new Set(); // turnIds whose done explanation body is collapsed
let tocOnlyBookmarks = false;   // within the Turns tab: show only bookmarked turns
let railTab = "turns";          // Contents pane active tab: "turns" | "groups"
let selectMode = false;         // main-screen "make a group" mode: pick a range of real prompt cards
let selectAnchor = null;        // first picked turn id (the range's one end)
let selectEnd = null;           // second picked turn id (the other end)
let selectSet = {};             // id -> true for cards currently in the selected range (render lookup)
let focusGroup = null;          // { startId, endId, label, memberIds } when a group focus view is open
let focusJustOpened = false;    // true for the first render after opening a focus view (scroll to top once)
let preFocusScroll = 0;         // main-stack scrollTop to restore when leaving the focus view

/* ---- settings (V5) ---- */
const SETTINGS_DEFAULTS = {
  confirmBeforeDeletingBookmark: true,
  doubleClickToRename: true,
  contentsPaneStartup: "remember",
  explainSections: { whatYouAsked: true, whatCopilotDid: true, codeChanges: true, commandsRun: true, diagrams: true, why: true, turnByTurn: true },
  explainStyle: { length: "medium", register: "balanced", focus: "balanced" },
  colorContrast: "normal",
};
let settings = mergeSettings(SETTINGS_DEFAULTS);
let settingsOpen = false;        // settings full-view mode is showing in the main pane

const RAIL_MIN = 140;
const CHAT_MIN = 220;
const NARROW_BP = 560;
const TIGHT_BP = 420;

/* ---- custom tooltip (reliable; native title tooltips are flaky in webviews) ---- */
const tipEl = document.createElement("div");
tipEl.className = "cl-tip";
document.body.appendChild(tipEl);
let tipTimer;
function showTip(el) {
  const text = el.getAttribute("data-tip");
  if (!text) return;
  tipEl.textContent = text;
  tipEl.style.visibility = "hidden";
  tipEl.classList.add("show");
  const r = el.getBoundingClientRect();
  const tr = tipEl.getBoundingClientRect();
  let top = r.bottom + 6;
  if (top + tr.height > window.innerHeight - 6) top = r.top - tr.height - 6;
  let left = r.left + r.width / 2 - tr.width / 2;
  left = Math.max(6, Math.min(left, window.innerWidth - tr.width - 6));
  tipEl.style.top = Math.max(6, top) + "px";
  tipEl.style.left = left + "px";
  tipEl.style.visibility = "visible";
}
function hideTip() { clearTimeout(tipTimer); tipEl.classList.remove("show"); }
document.addEventListener("mouseover", (e) => {
  const el = e.target.closest("[data-tip]");
  if (!el) return;
  if (e.relatedTarget && el.contains(e.relatedTarget)) return;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => showTip(el), 300);
});
document.addEventListener("mouseout", (e) => {
  const el = e.target.closest("[data-tip]");
  if (!el) return;
  if (e.relatedTarget && el.contains(e.relatedTarget)) return;
  hideTip();
});
document.addEventListener("mousedown", hideTip);
window.addEventListener("scroll", hideTip, true);

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function highlight(text, query) {
  const src = text || "";
  if (!query) return escapeHtml(src);
  const q = query.toLowerCase();
  const lower = src.toLowerCase();
  let out = "", idx = 0;
  while (true) {
    const found = lower.indexOf(q, idx);
    if (found < 0) { out += escapeHtml(src.slice(idx)); break; }
    out += escapeHtml(src.slice(idx, found));
    out += "<mark>" + escapeHtml(src.slice(found, found + q.length)) + "</mark>";
    idx = found + q.length;
  }
  return out;
}

function safeAnswer(html) {
  return (window.chatLandmarksSanitize ? window.chatLandmarksSanitize(html) : "");
}

function turnHtml(t) {
  const isOpen = expanded.has(t.id);
  // When expanded, the bookmark name is double-click-to-rename (hint + hook added only then).
  const labelAttrs = isOpen ? ' data-editlabel="' + t.id + '" data-tip="Double-click to rename"' : "";
  const label = t.label
    ? '<div class="label"' + labelAttrs + '><span class="lstar">&#9733;</span><span class="label-text">' + highlight(t.label, model.query) + "</span></div>"
    : "";
  const ccGlyph = t.changedCode
    ? '<span class="cc-glyph" data-tip="This prompt changed code">' + diffGlyph() + "</span>"
    : "";
  const star = '<span class="star ' + (t.bookmarked ? "on" : "") + '" data-star="' + t.id + '" data-tip="'
    + (t.bookmarked ? "Remove bookmark" : "Bookmark this prompt") + '">'
    + (t.bookmarked ? "&#9733;" : "&#9734;") + "</span>";
  const close = isOpen
    ? '<span class="collapse-btn" data-close="' + t.id + '" data-tip="Collapse (or double-click)">'
      + '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M4 10l4-4 4 4"/></svg>'
      + "</span>"
    : "";
  let extra = "";
  let promptInner = '<div class="prompt">' + highlight(t.promptText || "", model.query) + "</div>";
  if (isOpen) {
    // Expanded: the prompt itself becomes clampable (long prompts shouldn't dominate the card).
    promptInner = '<div class="prompt clampable" data-clampid="p:' + t.id + '">'
      + highlight(t.promptText || "", model.query) + "</div>"
      + '<button class="clamp-toggle" data-clamptoggle="p:' + t.id + '" hidden>Show more</button>';
    const answerBody = t.hasAnswer
      ? '<div class="answer-body clampable" data-clampid="a:' + t.id + '">' + safeAnswer(t.answerHtml) + "</div>"
        + '<button class="clamp-toggle" data-clamptoggle="a:' + t.id + '" hidden>Show more</button>'
      : '<div class="answer-body muted">(no response captured for this turn)</div>';
    const answer = '<div class="answer">' + answerBody + "</div>";
    // Meta line separates the prompt from the action toolbar (so the buttons don't crowd the prompt).
    // The changed-files dropdown renders directly under the toolbar (attached to its button); the AI
    // explanation sits below that, then the answer.
    extra = detailLineHtml(t) + cardToolsHtml(t) + ccBodyHtml(t) + explainSectionHtml(t) + answer;
  }
  return '<article class="turn ' + (isOpen ? "expanded " : "") + (t.bookmarked ? "bookmarked " : "") + (selectMode && selectSet[t.id] ? "sel " : "") + (t.inProgress ? "generating " : "") + (t.changedCode ? "changed-code" : "") + '" data-id="' + t.id + '">'
    + '<div class="cloud" data-cloud="' + t.id + '">'
    + ccGlyph + star + close
    + label
    + (t.inProgress ? genBadge() : "")
    + promptInner
    + extra
    + "</div>"
    + "</article>";
}

/** In-card marker shown while Copilot is still writing this (newest) turn's response. */
function genBadge() {
  return '<div class="gen-badge" data-tip="Copilot is still generating this response">'
    + '<span class="live-dot"></span><span>Generating&hellip;</span></div>';
}

/* ---- unified action toolbar (v3): Explain launcher + code-change actions ---- */
function cardToolsHtml(t) {
  const tools = [];
  const st = explainState[t.id];
  const hasExplain = st && (st.status === "streaming" || st.status === "done" || (st.status === "error" && st.text));
  // Explain launcher — the premium AI action. Hidden once a card exists (its header owns the controls).
  if (!hasExplain) {
    if (t.inProgress) {
      tools.push('<button class="ctool ctool-explain" disabled data-tip="Wait for this turn to finish before explaining">'
        + sparkGlyph() + '<span class="ctool-lbl">Explain</span></button>');
    } else {
      tools.push('<button class="ctool ctool-explain" data-explain="' + t.id + '" data-tip="Summarize what this prompt did, using AI">'
        + sparkGlyph() + '<span class="ctool-lbl">Explain</span></button>');
    }
  }
  if (t.changedCode) {
    const isReflected = reflection && reflection.turnId === t.id;
    if (isReflected) {
      tools.push('<button class="ctool ctool-editor ctool-on" data-clear="1" data-tip="Click to stop showing these changes in the editor">'
        + eyeGlyph() + '<span class="ctool-lbl">Showing</span></button>');
    } else {
      tools.push('<button class="ctool ctool-editor" data-reflect="' + t.id + '" data-tip="Highlight this prompt\u2019s changes in your open files">'
        + eyeGlyph() + '<span class="ctool-lbl">Show in editor</span></button>');
    }
    tools.push('<button class="ctool" data-cc-toggle="' + t.id + '" data-tip="See and open the files this prompt changed">'
      + filesGlyph() + '<span class="ctool-lbl">Changed files</span><span class="ctool-count">' + t.changedFileCount + "</span>"
      + '<span class="cc-caret">' + (ccOpen.has(t.id) ? "&#9662;" : "&#9656;") + "</span></button>");
  }
  if (!tools.length) return "";
  return '<div class="card-tools">' + tools.join("") + "</div>";
}

/* ---- changed-files panel (v2): dropdown body of file pills ---- */
function ccBodyHtml(t) {
  if (!t.changedCode || !ccOpen.has(t.id)) return "";
  const entry = ccCache[t.id];
  let body;
  if (!entry || entry.loading) body = '<div class="cc-status">Loading changed files&hellip;</div>';
  else if (!entry.files || !entry.files.length) body = '<div class="cc-status">No file changes recorded for this prompt.</div>';
  else body = entry.files.map((f) => filePillRow(t.id, f)).join("");
  return '<div class="cc-body">' + body + "</div>";
}

/* ---- subtle meta line (time · model · files) between the prompt and the action toolbar ---- */
function detailLineHtml(t) {
  const inner = '<span class="turn-no-inline">#' + t.number + "</span>"
    + (t.detailHtml ? ' <span class="dot">&middot;</span> ' + t.detailHtml : "");
  return '<div class="detail">' + inner + "</div>";
}

/* ---- explain block (v3): collapsible AI summary card with a self-contained header ---- */
function explainSectionHtml(t) {
  const st = explainState[t.id];
  if (!st) return "";
  const collapsed = explainCollapsed.has(t.id);

  if (st.status === "error") {
    const msg = (st.error && st.error.message) || "Something went wrong generating this explanation.";
    const retry = st.error && st.error.canRetry
      ? '<button class="ex-mini ex-retry" data-explainregen="' + t.id + '" data-tip="Try again">' + regenGlyph() + "Retry</button>"
      : "";
    const partial = st.text ? '<div class="ex-stream ex-dim">' + escapeHtml(st.text) + "</div>" : "";
    return '<div class="explain error">' + exHead(t, st, false)
      + '<div class="ex-body">' + partial + '<div class="ex-emsg">' + escapeHtml(msg) + "</div>" + retry + "</div></div>";
  }

  if (st.status === "streaming") {
    const bodyInner = st.text
      ? '<div class="ex-stream ex-live" id="ex-body-' + t.id + '">' + escapeHtml(st.text) + "</div>"
      : '<div class="ex-shimmer"><span></span><span></span><span></span></div>'
        + '<div class="ex-stream ex-live" id="ex-body-' + t.id + '" hidden></div>';
    return '<div class="explain streaming">' + exHead(t, st, false)
      + '<div class="ex-progress"><span></span></div>'
      + '<div class="ex-body">' + bodyInner + "</div></div>";
  }

  // done
  const body = collapsed
    ? '<div class="ex-preview">' + escapeHtml(firstLine(st.text)) + "</div>"
    : '<div class="ex-body"><div class="explain-md">' + safeAnswer(st.html || "") + "</div>"
      + (st.partial ? '<div class="ex-note">Stopped &mdash; showing the partial explanation.</div>' : "") + "</div>";
  return '<div class="explain done' + (st.stale ? " stale" : "") + (collapsed ? " collapsed" : "") + '">'
    + exHead(t, st, collapsed) + body + "</div>";
}

/** The explanation card's header: AI badge, title, dirty marker, and state-specific controls. */
function exHead(t, st, collapsed) {
  const badge = '<span class="ex-badge">' + sparkGlyph() + "AI</span>";
  let title = '<span class="ex-title">Explanation</span>';
  let dirty = "";
  let right = "";
  if (st.status === "streaming") {
    title = '<span class="ex-title">Explaining</span><span class="ex-gen"><span class="ex-dot"></span><span class="ex-gen-lbl">Generating&hellip;</span></span>';
    right = '<button class="ex-mini ex-stop" data-explainstop="' + t.id + '" data-tip="Stop and keep the partial explanation">'
      + stopGlyph() + '<span class="ex-mini-lbl">Stop</span></button>';
  } else if (st.status === "done") {
    if (st.stale) dirty = '<span class="ex-dirty" data-tip="The prompt changed since this was written \u2014 regenerate to refresh">' + clockGlyph() + '<span class="ex-dirty-lbl">out of date</span></span>';
    right = '<button class="ex-mini" data-explainregen="' + t.id + '" data-tip="Regenerate this explanation">' + regenGlyph() + "</button>"
      + '<button class="ex-mini" data-explaincopy="' + t.id + '" data-tip="Copy the explanation">' + copyGlyph() + "</button>"
      + '<button class="ex-mini ex-chev" data-excollapse="' + t.id + '" data-tip="' + (collapsed ? "Expand" : "Collapse (or double-click)") + '">'
      + chevGlyph(collapsed) + "</button>";
  }
  // The right-side controls are grouped and non-shrinking so they stay reachable when the panel is thin.
  const actions = right ? '<span class="ex-actions">' + right + "</span>" : "";
  return '<div class="ex-head">' + badge + title + dirty + actions + "</div>";
}

function firstLine(text) {
  const s = (text || "").trim();
  const nl = s.indexOf("\n");
  const line = nl >= 0 ? s.slice(0, nl) : s;
  return line.length > 140 ? line.slice(0, 140) + "\u2026" : (line || "Explanation ready.");
}

function sparkGlyph() {
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 1.5l1.4 3.6L13 6.5 9.4 8 8 11.5 6.6 8 3 6.5l3.6-1.4z" fill="currentColor"/><path d="M12.5 10.5l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" fill="currentColor"/></svg>';
}
function stopGlyph() {
  return '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="4" y="4" width="8" height="8" rx="1.2" fill="currentColor"/></svg>';
}
function regenGlyph() {
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M13 2.5V5h-2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function copyGlyph() {
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="5" y="5" width="8" height="9" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M3.5 10.5A1 1 0 0 1 2.5 9.5V3a1 1 0 0 1 1-1H9a1 1 0 0 1 1 1" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
}
function chevGlyph(collapsed) {
  const d = collapsed ? "M6 4l4 4-4 4" : "M4 6l4 4 4-4";
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function clockGlyph() {
  return '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 5v3.2l2 1.3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function filesGlyph() {
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4 2.5h5l3 3v8h-8z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M9 2.5V6h3" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>';
}

/** "Changed code" indicator: a diff — one line added (+), one removed (−). The literal picture of a code change. */
function diffGlyph() {
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">'
    + '<path d="M2 4.8h2.6M3.3 3.5v2.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
    + '<path d="M6.7 4.8H14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
    + '<path d="M2 11.2h2.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
    + '<path d="M6.7 11.2H11.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
    + "</svg>";
}

function badgeHtml(kind) {
  const map = {
    created: ["new", "cc-badge-new"],
    deleted: ["deleted", "cc-badge-del"],
    renamed: ["renamed", "cc-badge-ren"],
  };
  const b = map[kind];
  return b ? '<span class="cc-badge ' + b[1] + '">' + b[0] + "</span>" : "";
}

/** One changed file: a clickable pill row that expands to a compact diff card. */
function filePillRow(turnId, f) {
  const key = turnId + "::" + f.uri;
  const noDiff = f.unavailable || f.omitted;
  const open = fileDiffOpen.has(key);
  const stats = noDiff
    ? ""
    : '<span class="cc-stats"><span class="cc-add">+' + (f.adds || 0) + '</span><span class="cc-del">&minus;' + (f.dels || 0) + "</span></span>";
  const drift = f.drift === "changed"
    ? '<span class="cc-drift" data-tip="This file changed after this prompt">changed since</span>'
    : f.drift === "missing"
    ? '<span class="cc-drift">missing</span>'
    : "";
  const rename = f.oldPath ? '<span class="cc-old">' + escapeHtml(f.oldPath) + " &rarr; </span>" : "";
  const caret = noDiff
    ? '<span class="cc-caret cc-caret-blank"></span>'
    : '<span class="cc-caret">' + (open ? "&#9662;" : "&#9656;") + "</span>";
  const diffLink = noDiff
    ? '<span class="cc-unavail" data-tip="No before/after available">' + (f.omitted ? "diff not shown" : "diff unavailable") + "</span>"
    : '<span class="cc-act" data-fulldiff="' + escapeHtml(key) + '" data-tip="Open the full before \u2194 after diff in the editor">diff &#8599;</span>';
  // The whole row toggles the inline card (clicks on the file pill / diff link take precedence in the handler).
  const rowAttrs = noDiff
    ? ' class="cc-pillrow"'
    : ' class="cc-pillrow cc-clickable" data-cardtoggle="' + escapeHtml(key) + '" data-tip="' + (open ? "Hide the inline changes" : "Show the changes inline") + '"';
  const head = "<div" + rowAttrs + ">"
    + caret
    + badgeHtml(f.kind)
    + rename
    + filePillHtml(f.uri, f.basename)
    + stats + drift
    + '<span class="cc-pillrow-actions">' + diffLink + "</span>"
    + "</div>";
  let card = "";
  if (open && !noDiff) {
    const entry = fileDiffCache[key];
    if (!entry || entry.loading) card = '<div class="cc-card-body"><div class="cc-status">Loading&hellip;</div></div>';
    else card = '<div class="cc-card-body">' + compactDiffHtml(entry.diff) + "</div>";
  }
  return '<div class="cc-fileitem">' + head + card + "</div>";
}

/** Renders a compact unified diff (capped) inside an expanded file card. */
function compactDiffHtml(diff) {
  if (!diff || !diff.hunks || !diff.hunks.length) return '<div class="cc-status">No line changes.</div>';
  const rows = [];
  diff.hunks.forEach((h, hi) => {
    if (hi > 0) rows.push('<div class="dl dl-gap">&middot;&middot;&middot;</div>');
    h.lines.forEach((l) => {
      const cls = l.type === "add" ? "dl-add" : l.type === "del" ? "dl-del" : "dl-ctx";
      const sign = l.type === "add" ? "+" : l.type === "del" ? "-" : "\u00a0";
      rows.push('<div class="dl ' + cls + '"><span class="dl-sign">' + sign + "</span>" + escapeHtml(l.text) + "</div>");
    });
  });
  let html = '<div class="cc-diff">' + rows.join("") + "</div>";
  if (diff.truncated) html += '<div class="cc-status">Diff truncated \u2014 open the full diff for the rest.</div>';
  return html;
}

function filePillHtml(uri, label) {
  const safeUri = escapeHtml(uri);
  const text = escapeHtml(label || uri);
  return '<span class="file-pill" data-openfile="' + safeUri + '" data-tip="Open ' + text + '">'
    + (window.chatLandmarksFileIcon ? window.chatLandmarksFileIcon(uri || label) : "")
    + text + "</span>";
}

function eyeGlyph() {
  return '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 3.5C3.5 3.5 1.5 8 1.5 8s2 4.5 6.5 4.5S14.5 8 14.5 8 12.5 3.5 8 3.5z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>';
}

function requestCodeChanges(turnId) {
  if (ccCache[turnId] && !ccCache[turnId].loading) return;
  ccCache[turnId] = { loading: true };
  vscode.postMessage({ type: "requestCodeChanges", turnId: turnId });
}

function requestFileDiff(turnId, uri) {
  const key = turnId + "::" + uri;
  if (fileDiffCache[key] && !fileDiffCache[key].loading) return;
  fileDiffCache[key] = { loading: true };
  vscode.postMessage({ type: "requestFileDiff", turnId: turnId, uri: uri });
}

/* ---- settings (V5): merge, apply, full-view page, wiring ---- */
function mergeSettings(s) {
  s = s || {};
  return {
    confirmBeforeDeletingBookmark: typeof s.confirmBeforeDeletingBookmark === "boolean" ? s.confirmBeforeDeletingBookmark : SETTINGS_DEFAULTS.confirmBeforeDeletingBookmark,
    doubleClickToRename: typeof s.doubleClickToRename === "boolean" ? s.doubleClickToRename : SETTINGS_DEFAULTS.doubleClickToRename,
    contentsPaneStartup: s.contentsPaneStartup || SETTINGS_DEFAULTS.contentsPaneStartup,
    explainSections: Object.assign({}, SETTINGS_DEFAULTS.explainSections, s.explainSections || {}),
    explainStyle: Object.assign({}, SETTINGS_DEFAULTS.explainStyle, s.explainStyle || {}),
    colorContrast: s.colorContrast || SETTINGS_DEFAULTS.colorContrast,
  };
}

function applySettings() {
  const b = document.body;
  const levels = ["low", "normal", "high", "extra"];
  const c = levels.indexOf(settings.colorContrast) >= 0 ? settings.colorContrast : "normal";
  levels.forEach((lvl) => b.classList.toggle("contrast-" + lvl, c === lvl));
}

function setSettingPath(path, value) {
  const parts = path.split(".");
  if (parts.length === 1) settings[parts[0]] = value;
  else settings[parts[0]][parts[1]] = value;
}

function pushSettings() { vscode.postMessage({ type: "setSettings", settings: settings }); }

function openSettings() {
  if (selectMode) exitSelectMode();
  focusGroup = null;
  settingsOpen = true;
  render();
  const stack = document.getElementById("stack");
  if (stack) stack.scrollTop = 0;
}

function closeSettings() {
  settingsOpen = false;
  render();
}

function setSwitchHtml(key, checked) {
  return '<label class="set-switch"><input type="checkbox" data-set="' + key + '"' + (checked ? " checked" : "") + ' /><span class="track"></span><span class="knob"></span></label>';
}

function setSegHtml(path, value, opts) {
  let h = '<div class="seg" data-setseg="' + path + '">';
  for (let i = 0; i < opts.length; i++) {
    const on = opts[i][0] === value;
    h += '<button type="button" data-val="' + opts[i][0] + '"' + (on ? ' class="seg-on"' : "") + '>' + opts[i][1] + "</button>";
  }
  return h + "</div>";
}

function setRowHtml(label, desc, control) {
  return '<div class="set-row"><div class="set-text"><div class="set-label">' + label + "</div>"
    + (desc ? '<div class="set-desc">' + desc + "</div>" : "")
    + '</div><div class="set-control">' + control + "</div></div>";
}

function renderSettingsPage(stack) {
  const s = settings;
  let h = '<div class="settings-page">';
  h += '<div class="settings-head"><h1>Settings</h1><button class="settings-close" data-settingsclose>Close &#10005;</button></div>';

  h += '<div class="settings-section"><h2>Behavior</h2>';
  h += setRowHtml("Confirm before deleting", "Ask before removing a bookmark or group.", setSwitchHtml("confirmBeforeDeletingBookmark", s.confirmBeforeDeletingBookmark));
  h += setRowHtml("Double-click to rename", "Double-click a bookmark&#39;s name in its open card to rename it. When off, the name stays selectable and you rename from the Contents pane.", setSwitchHtml("doubleClickToRename", s.doubleClickToRename));
  h += setRowHtml("Contents panel on open", "How the Contents panel starts when the companion opens.", setSegHtml("contentsPaneStartup", s.contentsPaneStartup, [["open", "Open"], ["closed", "Closed"], ["remember", "Remember"]]));
  h += "</div>";

  h += '<div class="settings-section"><h2>AI Explain</h2>';
  h += '<div class="set-subhead">What the explanation includes</div>';
  h += setRowHtml("What you asked", "", setSwitchHtml("explainSections.whatYouAsked", s.explainSections.whatYouAsked));
  h += setRowHtml("What Copilot did", "", setSwitchHtml("explainSections.whatCopilotDid", s.explainSections.whatCopilotDid));
  h += setRowHtml("Code changes", "", setSwitchHtml("explainSections.codeChanges", s.explainSections.codeChanges));
  h += setRowHtml("Commands run", "", setSwitchHtml("explainSections.commandsRun", s.explainSections.commandsRun));
  h += setRowHtml("Explain diagrams", "Only when Copilot&#39;s answer includes a diagram.", setSwitchHtml("explainSections.diagrams", s.explainSections.diagrams));
  h += setRowHtml("Why", "", setSwitchHtml("explainSections.why", s.explainSections.why));
  h += setRowHtml("Turn-by-turn breakdown", "Group explanations only. On: each turn gets its own line. Off: one overall explanation of the whole group.", setSwitchHtml("explainSections.turnByTurn", s.explainSections.turnByTurn));
  h += '<div class="set-subhead">Explanation style</div>';
  h += setRowHtml("Length", "", setSegHtml("explainStyle.length", s.explainStyle.length, [["short", "Short"], ["medium", "Medium"], ["long", "Long"]]));
  h += setRowHtml("Register", "", setSegHtml("explainStyle.register", s.explainStyle.register, [["plain", "Plain"], ["balanced", "Balanced"], ["technical", "Technical"]]));
  h += setRowHtml("Focus", "", setSegHtml("explainStyle.focus", s.explainStyle.focus, [["recap", "Recap"], ["balanced", "Balanced"], ["reasoning", "Reasoning"]]));
  h += "</div>";

  h += '<div class="settings-section"><h2>Appearance</h2>';
  h += setRowHtml("Color contrast", "Overall contrast of the whole view — makes every color brighter/darker and more distinct, not just the accents.", setSegHtml("colorContrast", s.colorContrast, [["low", "Low"], ["normal", "Normal"], ["high", "High"], ["extra", "Extra"]]));
  h += "</div>";

  h += '<div class="settings-foot"><button class="set-reset" data-restoredefaults>Restore defaults</button></div>';
  h += "</div>";
  stack.innerHTML = h;
}

function handleSettingsClick(e) {
  if (e.target.closest("[data-settingsclose]")) { closeSettings(); return; }
  if (e.target.closest("[data-restoredefaults]")) { vscode.postMessage({ type: "restoreDefaultSettings" }); return; }
  const segBtn = e.target.closest("[data-setseg] button");
  if (segBtn) {
    const seg = segBtn.closest("[data-setseg]");
    setSettingPath(seg.getAttribute("data-setseg"), segBtn.getAttribute("data-val"));
    seg.querySelectorAll("button").forEach((b) => b.classList.toggle("seg-on", b === segBtn));
    applySettings();
    pushSettings();
  }
}

function handleSettingsChange(e) {
  const cb = e.target.closest("[data-set]");
  if (!cb) return;
  setSettingPath(cb.getAttribute("data-set"), !!cb.checked);
  applySettings();
  pushSettings();
}

function render() {
  hideTip();
  applySettings();
  renderHeader();
  renderNotice();
  renderStack();
  renderRail();
  applyLayout();
  syncGroupBtn();
  syncGenerating();
}

function renderHeader() {
  const titleEl = document.getElementById("session-title");
  const sub = document.getElementById("subtitle");
  const n = model.turns.length;
  if (titleEl) titleEl.textContent = model.title || (n ? "Copilot chat" : "");
  if (sub) sub.textContent = n ? (model.title ? "\u00b7 " : "") + n + (n === 1 ? " turn" : " turns") : "";
}

function renderNotice() {
  const el = document.getElementById("notice");
  if (!el) return;
  const notice = model.notice;
  if (!notice) { el.hidden = true; el.textContent = ""; return; }
  if (notice.kind === "unknownVersion") {
    el.textContent = "This session uses a newer Copilot format \u2014 showing what we can.";
  } else if (notice.kind === "unreadable") {
    el.textContent = "Couldn't read this session \u2014 Copilot's storage format may have changed. Your data is safe; this is a read-only view.";
  } else { el.hidden = true; el.textContent = ""; return; }
  el.hidden = false;
}

function renderStack() {
  const stack = document.getElementById("stack");
  if (!stack) return;
  stack.classList.toggle("selecting", selectMode);
  stack.classList.toggle("focus-mode", !!focusGroup && !selectMode && !loading && !settingsOpen);
  syncFocusModebar();

  // Settings full-view: swaps the whole pane (checked first so a background render can't kick you out).
  if (settingsOpen) { renderSettingsPage(stack); return; }

  // Loading state: shown on first open / reload / session switch until the model arrives.
  if (loading) {
    stack.innerHTML = loadingHtml();
    return;
  }

  if (!model.turns.length) {
    const diag = (model.diagnostics && model.diagnostics.length)
      ? '<details class="diag"><summary>Diagnostics (where I looked)</summary><pre>'
        + model.diagnostics.map(escapeHtml).join("\n") + "</pre></details>"
      : "";
    stack.innerHTML = '<div class="empty">No Copilot chat found for this workspace yet &mdash; start chatting in Copilot and it&#39;ll appear here.' + diag + "</div>";
    return;
  }

  // Group selection mode: show every turn collapsed under a sticky banner; clicks pick the range.
  if (selectMode) { renderSelectStack(stack); return; }

  // Group focus view: scope the stack to a group's member turns, under a super-card header.
  if (focusGroup) { renderFocusStack(stack); return; }

  const visible = model.turns.filter((t) => !t.hidden);
  const firstRender = lastCount === 0;
  const grew = model.turns.length > lastCount;
  const atBottom = stack.scrollHeight - stack.scrollTop - stack.clientHeight < 40;
  const prevTop = stack.scrollTop;

  // Auto-load a saved explanation the moment its card is open (instant on reopen/reload).
  for (const t of model.turns) {
    if (expanded.has(t.id) && t.hasExplanation && !explainState[t.id]) {
      explainState[t.id] = { status: "streaming", text: "" };
      vscode.postMessage({ type: "requestExplain", turnId: t.id, regenerate: false });
    }
  }

  stack.innerHTML = visible.length
    ? visible.map(turnHtml).join("\n")
    : '<div class="no-matches">No turns match the current filter.</div>';

  if (window.chatLandmarksEnrich) {
    stack.querySelectorAll(".answer-body, .explain-md").forEach((el) => window.chatLandmarksEnrich(el));
  }
  setupClamps();
  // Re-measure after layout settles (syntax highlight / fonts / images can change heights).
  requestAnimationFrame(setupClamps);

  if (!firstRender && grew && atBottom) {
    stack.scrollTop = stack.scrollHeight;
    showPill(false);
  } else {
    stack.scrollTop = prevTop;
    if (!firstRender && grew) showPill(true);
  }
  lastCount = model.turns.length;
}

/* ---- group selection mode (V4): create a group by picking a range of real prompt cards ---- */
function selectRangeIds() {
  if (!selectAnchor) return [];
  if (!selectEnd) return [selectAnchor];
  return rangeSelectIds(orderedTurnIds(), selectAnchor, selectEnd);
}

function renderSelectStack(stack) {
  const range = selectRangeIds();
  selectSet = {};
  range.forEach((id) => { selectSet[id] = true; });
  const prevTop = stack.scrollTop;
  stack.innerHTML = selectBannerHtml(range.length) + model.turns.map(turnHtml).join("\n");
  setupClamps();
  stack.scrollTop = prevTop;
}

function selectBannerHtml(count) {
  const canGroup = count >= 2;
  const msg = !selectAnchor
    ? "Pick the first turn of the group"
    : !selectEnd
      ? "Now pick the last turn"
      : count + (count === 1 ? " turn selected" : " turns selected");
  const bracket = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M5.5 2.5H3.5v11h2M10.5 2.5h2v11h-2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return '<div class="select-banner">'
    + '<div class="select-msg"><span class="select-ico">' + bracket + "</span>" + msg + "</div>"
    + '<div class="select-actions">'
    + '<button class="select-go" id="select-confirm"' + (canGroup ? "" : " disabled") + '>Group ' + (canGroup ? count + " turns" : "\u2026") + "</button>"
    + '<button class="select-cancel" id="select-cancel">Cancel</button>'
    + "</div></div>";
}

function pickSelect(id) {
  if (!selectAnchor || (selectAnchor && selectEnd)) {
    // Fresh pick (or a third click restarts): this becomes the new anchor.
    selectAnchor = id;
    selectEnd = null;
  } else {
    selectEnd = id; // second pick closes the range (order-independent)
  }
  render();
}

function enterSelectMode() {
  if (model.turns.length < 2) return;
  if (focusGroup) focusGroup = null;
  selectMode = true;
  selectAnchor = null;
  selectEnd = null;
  expanded.clear(); // auto-collapse everything so the whole conversation is pickable at a glance
  render();
  const stack = document.getElementById("stack");
  if (stack) stack.scrollTop = 0;
}

function exitSelectMode() {
  selectMode = false;
  selectAnchor = null;
  selectEnd = null;
  selectSet = {};
  render();
}

/* ---- group focus view (V4): distinct mode — mode bar + framed member turns + footer exit ---- */
function renderFocusStack(stack) {
  const memberSet = {};
  focusGroup.memberIds.forEach((id) => { memberSet[id] = true; });
  const members = model.turns.filter((t) => memberSet[t.id]);
  const scopeId = groupScopeId(focusGroup.startId, focusGroup.endId);

  // Auto-load a saved group explanation the moment the focus view opens.
  if (focusGroup.hasExplanation && !explainState[scopeId]) {
    explainState[scopeId] = { status: "streaming", text: "" };
    vscode.postMessage({ type: "requestExplain", turnId: scopeId, regenerate: false });
  }

  const prevTop = stack.scrollTop;
  stack.innerHTML = groupHeaderHtml(scopeId)
    + '<div class="focus-members-label">' + members.length + " turns in this group</div>"
    + members.map(turnHtml).join("\n");

  if (window.chatLandmarksEnrich) {
    stack.querySelectorAll(".answer-body, .explain-md").forEach((el) => window.chatLandmarksEnrich(el));
  }
  setupClamps();
  requestAnimationFrame(setupClamps);
  // Scroll to the top only on a fresh open; otherwise preserve position across re-renders (streaming, etc.).
  stack.scrollTop = focusJustOpened ? 0 : prevTop;
  focusJustOpened = false;
}

/** Fills the persistent (non-scrolling) mode bar so the group + exit are always visible. */
function syncFocusModebar() {
  const bar = document.getElementById("focus-modebar");
  if (!bar) return;
  const on = !!focusGroup && !selectMode && !loading && !settingsOpen;
  bar.hidden = !on;
  if (!on) return;
  const nameEl = document.getElementById("focus-modebar-name");
  const subEl = document.getElementById("focus-modebar-sub");
  const n = focusGroup.memberIds.length;
  if (nameEl) nameEl.textContent = focusGroup.label || ("Turns");
  if (subEl) subEl.textContent = "Viewing " + n + (n === 1 ? " turn" : " turns") + " as a group";
}

/** The group aggregate-tools super-card: Explain / Show-in-editor / Changed-files for the whole range. */
function groupHeaderHtml(scopeId) {
  const ccEntry = ccCache[scopeId];
  const netCount = ccEntry && ccEntry.files ? ccEntry.files.length : null;
  const changedCode = netCount === null || netCount > 0;
  const scopeObj = { id: scopeId, changedCode: changedCode, changedFileCount: netCount === null ? "" : netCount, inProgress: false };
  const tools = groupToolsHtml(scopeObj);
  const body = '<div class="focus-body">' + tools + ccBodyHtml(scopeObj) + explainSectionHtml(scopeObj) + "</div>";
  return '<div class="focus-head"><div class="focus-head-label">This group</div>' + body + "</div>";
}

/** Aggregate action toolbar for a group header (Explain + show-in-editor + changed files), keyed by scope. */
function groupToolsHtml(t) {
  const tools = [];
  const st = explainState[t.id];
  const hasExplain = st && (st.status === "streaming" || st.status === "done" || (st.status === "error" && st.text));
  if (!hasExplain) {
    tools.push('<button class="ctool ctool-explain" data-explain="' + t.id + '" data-tip="Summarize this whole group, using AI">'
      + sparkGlyph() + '<span class="ctool-lbl">Explain</span></button>');
  }
  if (t.changedCode) {
    const isReflected = reflection && reflection.turnId === t.id;
    if (isReflected) {
      tools.push('<button class="ctool ctool-editor ctool-on" data-clear="1" data-tip="Click to stop showing these changes in the editor">'
        + eyeGlyph() + '<span class="ctool-lbl">Showing</span></button>');
    } else {
      tools.push('<button class="ctool ctool-editor" data-reflect="' + t.id + '" data-tip="Highlight this group\u2019s net changes in your open files">'
        + eyeGlyph() + '<span class="ctool-lbl">Show in editor</span></button>');
    }
    const cnt = t.changedFileCount === "" ? "" : '<span class="ctool-count">' + t.changedFileCount + "</span>";
    tools.push('<button class="ctool" data-cc-toggle="' + t.id + '" data-tip="See and open the files this group changed">'
      + filesGlyph() + '<span class="ctool-lbl">Changed files</span>' + cnt
      + '<span class="cc-caret">' + (ccOpen.has(t.id) ? "&#9662;" : "&#9656;") + "</span></button>");
  }
  return '<div class="card-tools">' + tools.join("") + "</div>";
}

function openGroup(startId, endId, label) {
  const memberIds = rangeSelectIds(orderedTurnIds(), startId, endId);
  if (!memberIds.length) return;
  const stack = document.getElementById("stack");
  if (stack && !focusGroup) preFocusScroll = stack.scrollTop;
  let hasExplanation = false;
  const saved = model.toc && model.toc.saved ? model.toc.saved : [];
  for (const s of saved) if (s.startId === startId && s.endId === endId) hasExplanation = !!s.hasExplanation;
  focusGroup = { startId: startId, endId: endId, label: label, memberIds: memberIds, hasExplanation: hasExplanation };
  focusJustOpened = true;
  const scopeId = groupScopeId(startId, endId);
  requestCodeChanges(scopeId); // learn the net file count / drive the changed-files panel
  render();
}

function closeFocus() {
  focusGroup = null;
  render();
  const stack = document.getElementById("stack");
  if (stack) stack.scrollTop = preFocusScroll;
}

/** Keep an open focus view consistent with the latest model: close if the group was deleted, else
 *  refresh its label / members / explanation flag (rename, or the session grew). */
function reconcileFocusGroup() {
  if (!focusGroup) return;
  const saved = model.toc && model.toc.saved ? model.toc.saved : [];
  let entry = null;
  for (const s of saved) if (s.isGroup && s.startId === focusGroup.startId && s.endId === focusGroup.endId) entry = s;
  if (!entry) { focusGroup = null; return; }
  focusGroup.label = entry.label;
  focusGroup.hasExplanation = !!entry.hasExplanation;
  focusGroup.memberIds = rangeSelectIds(orderedTurnIds(), focusGroup.startId, focusGroup.endId);
}

function loadingHtml() {
  const card = '<div class="skel-card"><div class="skel-line mid"></div><div class="skel-line"></div>'
    + '<div class="skel-line short"></div></div>';
  return '<div class="loading"><div class="loading-head"><span class="loading-spinner"></span>'
    + "<span>Loading session&hellip;</span></div>" + card + card + card + "</div>";
}

/* ---- collapsible long prompt / answer: measure overflow and toggle a clamp ---- */
const CLAMP_MAX = { p: 84, a: 240 };
function setupClamps() {
  const stack = document.getElementById("stack");
  if (!stack) return;
  stack.querySelectorAll("[data-clampid]").forEach((el) => {
    const id = el.getAttribute("data-clampid");
    const max = CLAMP_MAX[id.charAt(0)] || 200;
    // Measure full height with the clamp removed, then re-apply if long and not user-expanded.
    el.classList.remove("clamped");
    const isLong = el.scrollHeight > max + 16;
    if (isLong && !clampShown.has(id)) el.classList.add("clamped");
    // The toggle button is the clampable element's immediate next sibling (robust; no selector escaping).
    const toggle = el.nextElementSibling;
    if (toggle && toggle.classList.contains("clamp-toggle")) {
      toggle.hidden = !isLong;
      toggle.textContent = el.classList.contains("clamped") ? "Show more" : "Show less";
    }
  });
}

function syncGenerating() {
  const live = document.getElementById("live");
  if (!live) return;
  // Persistent: shown the whole time Copilot is still writing the newest turn (until its result lands).
  const generating = !loading && !!model.turns && model.turns.some((t) => t.inProgress);
  live.hidden = !generating;
}

function showPill(show) {
  const pill = document.getElementById("new-pill");
  if (pill) pill.hidden = !show;
}

function groupScopeId(startId, endId) { return "g:" + startId + ".." + endId; }

/** Contiguous id slice between two ids in the ordered turn list (direction-agnostic). */
function rangeSelectIds(orderedIds, aId, bId) {
  const a = orderedIds.indexOf(aId);
  const b = orderedIds.indexOf(bId);
  if (a < 0 || b < 0) return [];
  return orderedIds.slice(Math.min(a, b), Math.max(a, b) + 1);
}

function orderedTurnIds() {
  return (model.toc && model.toc.turns ? model.toc.turns : []).map((t) => t.id);
}

function savedRow(e) {
  const q = model.query;
  const nameCls = e.label ? "rail-name" : "rail-name unnamed";
  const badge = e.isGroup ? '<span class="rail-badge" data-tip="' + e.memberCount + ' turns">' + e.memberCount + "</span>" : "";
  const icon = e.isGroup ? "&#9776;" : "&#9733;";
  const openAttr = e.isGroup
    ? 'data-opengroup="' + e.startId + "|" + e.endId + "|" + encodeURIComponent(e.label || "") + '" data-tip="Open this group"'
    : 'data-jump="' + e.startId + '" data-tip="Jump to this prompt"';
  return '<div class="rail-row" ' + openAttr + ">"
    + '<span class="rail-star">' + icon + "</span>"
    + '<div class="rail-main"><div class="' + nameCls + '">' + highlight(e.label || "(unnamed)", q) + "</div></div>"
    + badge
    + '<div class="rail-actions">'
    + '<span class="rail-btn" data-rename="' + e.startId + "|" + e.endId + '" data-tip="Rename">&#9998;</span>'
    + '<span class="rail-btn" data-delete="' + e.startId + "|" + e.endId + '" data-tip="Delete">&#215;</span>'
    + "</div></div>";
}

function tocRow(t, q, hidden) {
  if (hidden) return "";
  const cls = "toc-row" + (t.bookmarked ? " bm" : "");
  const diffMark = t.changedCode ? '<span class="toc-mk-edit" data-tip="Changed code">' + diffGlyph() + "</span>" : "";
  const star = '<span class="toc-star ' + (t.bookmarked ? "on" : "off") + '" data-tocstar="' + t.id + '" data-tip="'
    + (t.bookmarked ? "Remove bookmark" : "Bookmark this turn") + '">'
    + (t.bookmarked ? "&#9733;" : "&#9734;") + "</span>";
  return '<div class="' + cls + '" data-jump="' + t.id + '" data-tip="Jump to turn ' + t.number + '">'
    + '<span class="toc-no">' + t.number + "</span>"
    + '<span class="toc-snip">' + highlight(t.promptSnippet || "(empty)", q) + "</span>"
    + '<span class="toc-marks">' + diffMark + star + "</span>"
    + "</div>";
}

function renderRail() {
  const list = document.getElementById("toc-list");
  const subbar = document.getElementById("turns-subbar");
  const tabTurns = document.getElementById("tab-turns");
  const tabGroups = document.getElementById("tab-groups");
  const turnsCount = document.getElementById("tab-turns-count");
  const groupsCount = document.getElementById("tab-groups-count");
  if (!list) return;

  if (loading) {
    if (subbar) subbar.hidden = true;
    if (turnsCount) turnsCount.textContent = "";
    if (groupsCount) groupsCount.textContent = "";
    list.innerHTML = '<div class="rail-empty">Loading&hellip;</div>';
    return;
  }

  const toc = model.toc || { saved: [], turns: [] };
  const saved = toc.saved || [];
  const groups = saved.filter((e) => e.isGroup);
  const bookmarks = saved.filter((e) => !e.isGroup);

  // Each tab shows its count only while it's the active tab.
  if (tabTurns) tabTurns.classList.toggle("active", railTab === "turns");
  if (tabGroups) tabGroups.classList.toggle("active", railTab === "groups");
  if (turnsCount) turnsCount.textContent = railTab === "turns" && model.turns.length ? String(model.turns.length) : "";
  if (groupsCount) groupsCount.textContent = railTab === "groups" && groups.length ? String(groups.length) : "";
  if (subbar) subbar.hidden = railTab !== "turns";

  if (railTab === "groups") {
    list.innerHTML = groups.length
      ? groups.map(savedRow).join("\n")
      : '<div class="rail-empty">No groups yet &mdash; use the <b>Group</b> button above the conversation to make one.</div>';
    return;
  }

  // Turns tab
  const q = model.query;
  const hiddenIds = new Set(model.turns.filter((t) => t.hidden).map((t) => t.id));
  if (!model.turns.length) {
    list.innerHTML = '<div class="rail-empty">No turns yet &mdash; start chatting in Copilot.</div>';
    return;
  }
  const rows = (model.toc && model.toc.turns ? model.toc.turns : [])
    .map((t) => (tocOnlyBookmarks && !t.bookmarked) ? "" : tocRow(t, q, hiddenIds.has(t.id)))
    .join("");
  if (rows.trim()) {
    list.innerHTML = rows;
  } else if (tocOnlyBookmarks) {
    list.innerHTML = '<div class="rail-empty">No bookmarked turns yet &mdash; click the &#9733; on any turn to save it.</div>';
  } else {
    list.innerHTML = '<div class="rail-empty">No turns match the current filter.</div>';
  }
}

function jumpTo(id) {
  // Jumping always targets the full conversation; leave any open focus view first.
  if (focusGroup) focusGroup = null;
  expanded.add(id);
  render();
  const sel = (window.CSS && CSS.escape) ? CSS.escape(id) : id;
  const el = document.querySelector('.turn[data-id="' + sel + '"]');
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 1200);
  }
}

/* ---- responsive layout: rail visibility, width, narrow class ---- */
function applyLayout() {
  const w = document.body.clientWidth || window.innerWidth;
  document.body.classList.toggle("narrow", w < NARROW_BP);
  document.body.classList.toggle("tight", w < TIGHT_BP);

  const rail = document.getElementById("rail");
  const splitter = document.getElementById("splitter");
  const toggle = document.getElementById("rail-toggle");

  const maxRail = Math.max(RAIL_MIN, Math.floor(w * 0.6));
  const width = Math.min(Math.max(prefs.railWidth, RAIL_MIN), maxRail);
  document.documentElement.style.setProperty("--rail-w", width + "px");

  // When the user opens the rail we ALWAYS show it. If the pane is too thin to hold
  // both side-by-side, the rail floats OVER the conversation (so the toggle is never a no-op).
  const sideBySideFits = w >= width + CHAT_MIN;

  if (rail) {
    rail.hidden = !prefs.railOpen;
    rail.classList.toggle("overlay", prefs.railOpen && !sideBySideFits);
  }
  if (splitter) splitter.hidden = !(prefs.railOpen && sideBySideFits);

  if (toggle) {
    toggle.classList.toggle("active", prefs.railOpen);
    toggle.setAttribute("data-tip", prefs.railOpen ? "Hide contents panel" : "Show contents panel");
  }

  document.body.classList.toggle("settings-open", settingsOpen);
  const gear = document.getElementById("gear");
  if (gear) gear.hidden = selectMode || loading; // (also hidden via CSS while settings are open)
}

function setRailOpen(open) {
  prefs.railOpen = open;
  applyLayout();
  vscode.postMessage({ type: "setUiPrefs", railOpen: prefs.railOpen, railWidth: prefs.railWidth });
}

/* ---- wiring ---- */
const stackForClicks = document.getElementById("stack");
const openedAt = {};

/* persistent group mode bar lives outside the stack; its Close button exits the focus view */
const focusModebar = document.getElementById("focus-modebar");
if (focusModebar) focusModebar.addEventListener("click", (e) => {
  if (e.target.closest(".focus-exit")) closeFocus();
});

/* settings full-view: toggle switches fire 'change'; the gear (fixed, bottom-left) opens the page */
if (stackForClicks) stackForClicks.addEventListener("change", (e) => { if (settingsOpen) handleSettingsChange(e); });
const gearBtn = document.getElementById("gear");
if (gearBtn) gearBtn.addEventListener("click", openSettings);

// Single click: bookmark star, close button, or OPEN a collapsed turn.
// (Single click on an already-expanded turn does nothing, so text stays selectable.)
stackForClicks.addEventListener("click", (e) => {
  // Settings full-view swallows stack clicks (close/segmented/restore).
  if (settingsOpen) { handleSettingsClick(e); return; }
  // Group selection mode swallows all card interactions: clicks pick the range or hit the banner buttons.
  if (selectMode) {
    if (e.target.closest("#select-cancel")) { exitSelectMode(); return; }
    if (e.target.closest("#select-confirm")) {
      const r = selectRangeIds();
      if (r.length >= 2) {
        vscode.postMessage({ type: "createGroup", startId: r[0], endId: r[r.length - 1] });
        exitSelectMode();
      }
      return;
    }
    const card = e.target.closest(".turn[data-id]");
    if (card) { e.preventDefault(); e.stopPropagation(); pickSelect(card.getAttribute("data-id")); }
    return;
  }
  const star = e.target.closest("[data-star]");
  if (star) {
    e.stopPropagation();
    vscode.postMessage({ type: "toggleBookmark", turnId: star.getAttribute("data-star") });
    return;
  }
  const close = e.target.closest("[data-close]");
  if (close) {
    e.stopPropagation();
    expanded.delete(close.getAttribute("data-close"));
    render();
    return;
  }
  // File pills (in answers/tool rows) and code-changes rows open files/diffs read-only.
  const pill = e.target.closest("[data-openfile]");
  if (pill) {
    e.preventDefault();
    e.stopPropagation();
    vscode.postMessage({ type: "openFile", uri: pill.getAttribute("data-openfile") });
    return;
  }
  if (handleCodeChangesClick(e)) return;
  if (handleExplainClick(e)) return;
  // Long-content "Show more/less" toggle for a prompt or answer.
  const clamp = e.target.closest("[data-clamptoggle]");
  if (clamp) {
    e.stopPropagation();
    const cid = clamp.getAttribute("data-clamptoggle");
    if (clampShown.has(cid)) clampShown.delete(cid);
    else clampShown.add(cid);
    setupClamps();
    return;
  }
  if (e.target.closest("summary") || e.target.closest("a")) return;
  const cloud = e.target.closest("[data-cloud]");
  if (!cloud) return;
  const id = cloud.getAttribute("data-cloud");
  if (expanded.has(id)) return; // already open: ignore single clicks (allow text selection)
  expanded.add(id);
  openedAt[id] = Date.now();
  render();
});

// Handles all clicks inside the "Code changes" block. Returns true if the event was consumed.
function handleCodeChangesClick(e) {
  const reflect = e.target.closest("[data-reflect]");
  if (reflect) {
    e.stopPropagation();
    vscode.postMessage({ type: "reflectInEditor", turnId: reflect.getAttribute("data-reflect") });
    return true;
  }
  const clear = e.target.closest("[data-clear]");
  if (clear) {
    e.stopPropagation();
    vscode.postMessage({ type: "clearReflection" });
    return true;
  }
  const ccToggle = e.target.closest("[data-cc-toggle]");
  if (ccToggle) {
    e.stopPropagation();
    const id = ccToggle.getAttribute("data-cc-toggle");
    if (ccOpen.has(id)) ccOpen.delete(id);
    else { ccOpen.add(id); requestCodeChanges(id); }
    render();
    return true;
  }
  const fullDiff = e.target.closest("[data-fulldiff]");
  if (fullDiff) {
    e.stopPropagation();
    const key = fullDiff.getAttribute("data-fulldiff");
    const cut = key.indexOf("::");
    vscode.postMessage({ type: "openFileDiff", turnId: key.slice(0, cut), uri: key.slice(cut + 2), mode: "beforeAfter" });
    return true;
  }
  const cardToggle = e.target.closest("[data-cardtoggle]");
  if (cardToggle) {
    e.stopPropagation();
    const key = cardToggle.getAttribute("data-cardtoggle");
    if (fileDiffOpen.has(key)) fileDiffOpen.delete(key);
    else {
      fileDiffOpen.add(key);
      const cut = key.indexOf("::");
      requestFileDiff(key.slice(0, cut), key.slice(cut + 2));
    }
    render();
    return true;
  }
  return false;
}

// Handles all clicks inside the "Explain" block. Returns true if the event was consumed.
function handleExplainClick(e) {
  const ex = e.target.closest("[data-explain]");
  if (ex) {
    e.stopPropagation();
    vscode.postMessage({ type: "requestExplain", turnId: ex.getAttribute("data-explain"), regenerate: false });
    return true;
  }
  const stop = e.target.closest("[data-explainstop]");
  if (stop) {
    e.stopPropagation();
    vscode.postMessage({ type: "stopExplain", turnId: stop.getAttribute("data-explainstop") });
    return true;
  }
  const regen = e.target.closest("[data-explainregen]");
  if (regen) {
    e.stopPropagation();
    const id = regen.getAttribute("data-explainregen");
    explainState[id] = { status: "streaming", text: "" };
    vscode.postMessage({ type: "requestExplain", turnId: id, regenerate: true });
    render();
    return true;
  }
  const copy = e.target.closest("[data-explaincopy]");
  if (copy) {
    e.stopPropagation();
    const st = explainState[copy.getAttribute("data-explaincopy")];
    if (st && st.text) vscode.postMessage({ type: "copyText", text: st.text });
    return true;
  }
  const coll = e.target.closest("[data-excollapse]");
  if (coll) {
    e.stopPropagation();
    const id = coll.getAttribute("data-excollapse");
    if (explainCollapsed.has(id)) explainCollapsed.delete(id);
    else explainCollapsed.add(id);
    render();
    return true;
  }
  return false;
}

// Double click: CLOSE an expanded turn. Opening stays single-click.
stackForClicks.addEventListener("dblclick", (e) => {
  if (settingsOpen) return; // settings page has no card gestures
  if (selectMode) return; // no card open/close/rename gestures while picking a group
  // Double-click a bookmark's name (while its card is open) to rename it — not collapse.
  const editLabel = e.target.closest("[data-editlabel]");
  if (editLabel) {
    if (!settings.doubleClickToRename) return; // gesture disabled: leave the name selectable, rename via Contents pane
    const lid = editLabel.getAttribute("data-editlabel");
    // Guard against the just-opened case (double-clicking a collapsed bookmark merely opens it).
    if (expanded.has(lid) && Date.now() - (openedAt[lid] || 0) >= 400) {
      e.stopPropagation();
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.removeAllRanges) sel.removeAllRanges();
      vscode.postMessage({ type: "renameBookmark", turnId: lid });
      return;
    }
  }
  // Double-click a finished explanation to collapse it (no tap-to-expand; header buttons excluded).
  const exCard = e.target.closest(".explain");
  if (exCard) {
    if (exCard.classList.contains("done") && !exCard.classList.contains("collapsed") && !e.target.closest(".ex-actions")) {
      const turnEl = e.target.closest(".turn");
      const tid = turnEl && turnEl.getAttribute("data-id");
      if (tid) {
        e.stopPropagation();
        explainCollapsed.add(tid);
        const sel = window.getSelection && window.getSelection();
        if (sel && sel.removeAllRanges) sel.removeAllRanges();
        render();
      }
    }
    return; // never fall through to collapse the whole turn
  }
  if (e.target.closest("[data-star]") || e.target.closest("[data-close]") ||
      e.target.closest("summary") || e.target.closest("a") || e.target.closest(".card-tools") ||
      e.target.closest(".cc-body") || e.target.closest(".explain") || e.target.closest("[data-clamptoggle]") ||
      e.target.closest("[data-openfile]") || e.target.closest(".tool-item") || e.target.closest(".fa-group")) return;
  const cloud = e.target.closest("[data-cloud]");
  if (!cloud) return;
  const id = cloud.getAttribute("data-cloud");
  if (!expanded.has(id)) return;
  if (Date.now() - (openedAt[id] || 0) < 400) return; // ignore the dblclick right after a single-click open
  expanded.delete(id);
  const sel = window.getSelection && window.getSelection();
  if (sel && sel.removeAllRanges) sel.removeAllRanges();
  render();
});

const expandAll = document.getElementById("expand-all");
const collapseAll = document.getElementById("collapse-all");
if (expandAll) expandAll.addEventListener("click", () => { model.turns.forEach((t) => expanded.add(t.id)); render(); });
if (collapseAll) collapseAll.addEventListener("click", () => { expanded.clear(); render(); });

const groupStart = document.getElementById("group-start");
if (groupStart) groupStart.addEventListener("click", () => { if (selectMode) exitSelectMode(); else enterSelectMode(); });
function syncGroupBtn() { if (groupStart) groupStart.classList.toggle("active", selectMode); }

const railToggle = document.getElementById("rail-toggle");
if (railToggle) railToggle.addEventListener("click", () => setRailOpen(!prefs.railOpen));
const railChevron = document.getElementById("rail-collapse");
if (railChevron) railChevron.addEventListener("click", () => setRailOpen(false));

const tocOnly = document.getElementById("toc-onlybm");
if (tocOnly) tocOnly.addEventListener("change", () => { tocOnlyBookmarks = tocOnly.checked; renderRail(); });

const railTabs = document.querySelector(".rail-tabs");
if (railTabs) railTabs.addEventListener("click", (e) => {
  const tab = e.target.closest("[data-tab]");
  if (!tab) return;
  railTab = tab.getAttribute("data-tab");
  renderRail();
});

const railBody = document.getElementById("rail-body");
if (railBody) railBody.addEventListener("click", (e) => {
  const tocStar = e.target.closest("[data-tocstar]");
  if (tocStar) {
    e.stopPropagation();
    vscode.postMessage({ type: "toggleBookmark", turnId: tocStar.getAttribute("data-tocstar") });
    return;
  }
  const rename = e.target.closest("[data-rename]");
  if (rename) {
    e.stopPropagation();
    const parts = rename.getAttribute("data-rename").split("|");
    vscode.postMessage({ type: "renameBookmark", startId: parts[0], endId: parts[1] || parts[0] });
    return;
  }
  const del = e.target.closest("[data-delete]");
  if (del) {
    e.stopPropagation();
    const parts = del.getAttribute("data-delete").split("|");
    vscode.postMessage({ type: "deleteBookmark", startId: parts[0], endId: parts[1] || parts[0] });
    return;
  }
  const groupRow = e.target.closest("[data-opengroup]");
  if (groupRow) {
    const parts = groupRow.getAttribute("data-opengroup").split("|");
    openGroup(parts[0], parts[1], decodeURIComponent(parts[2] || ""));
    return;
  }
  const row = e.target.closest("[data-jump]");
  if (row) jumpTo(row.getAttribute("data-jump"));
});

/* splitter drag (rail is docked RIGHT: width tracks the cursor's distance from the right edge) */
const splitterEl = document.getElementById("splitter");
if (splitterEl) {
  splitterEl.addEventListener("mousedown", (e) => {
    e.preventDefault();
    splitterEl.classList.add("dragging");
    const onMove = (ev) => {
      const w = document.body.clientWidth || window.innerWidth;
      const maxRail = Math.max(RAIL_MIN, Math.floor(w * 0.5));
      const next = Math.min(Math.max(w - ev.clientX, RAIL_MIN), maxRail);
      prefs.railWidth = next;
      document.documentElement.style.setProperty("--rail-w", next + "px");
    };
    const onUp = () => {
      splitterEl.classList.remove("dragging");
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      vscode.postMessage({ type: "setUiPrefs", railOpen: prefs.railOpen, railWidth: prefs.railWidth });
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  });
}

/* filter */
const queryInput = document.getElementById("filter-query");
const bookmarkedInput = document.getElementById("filter-bookmarked");
let filterTimer;
function sendFilter() {
  vscode.postMessage({
    type: "setFilter",
    query: queryInput ? queryInput.value : "",
    bookmarkedOnly: bookmarkedInput ? bookmarkedInput.checked : false,
  });
}
if (queryInput) queryInput.addEventListener("input", () => { clearTimeout(filterTimer); filterTimer = setTimeout(sendFilter, 120); });
if (bookmarkedInput) bookmarkedInput.addEventListener("change", sendFilter);

/* new-turn pill */
const stackEl = document.getElementById("stack");
const pill = document.getElementById("new-pill");
if (pill && stackEl) pill.addEventListener("click", () => { stackEl.scrollTop = stackEl.scrollHeight; pill.hidden = true; });
if (stackEl && pill) stackEl.addEventListener("scroll", () => {
  if (stackEl.scrollHeight - stackEl.scrollTop - stackEl.clientHeight < 40) pill.hidden = true;
});

window.addEventListener("resize", () => { applyLayout(); if (!loading) setupClamps(); });

/* header session picker */
const titleWrap = document.getElementById("session-picker");
const titleCaret = document.getElementById("session-picker-caret");
// The caret switches sessions on click; double-clicking the title area does too. Single clicks on the
// title fall through so its text stays selectable.
if (titleCaret) titleCaret.addEventListener("click", (e) => { e.stopPropagation(); vscode.postMessage({ type: "pickSession" }); });
if (titleWrap) titleWrap.addEventListener("dblclick", () => {
  const sel = window.getSelection && window.getSelection();
  if (sel && sel.removeAllRanges) sel.removeAllRanges();
  vscode.postMessage({ type: "pickSession" });
});

window.addEventListener("message", (e) => {
  const msg = e.data;
  if (msg.type === "render") {
    // A change of sessionId means we switched sessions (not new turns in the same one): reset the
    // growth baseline so it doesn't flash the "new turns" pill / live dot, and forget clamp choices.
    if (model && msg.model && msg.model.sessionId !== currentSessionId) {
      currentSessionId = msg.model.sessionId;
      lastCount = 0;
      clampShown.clear();
      focusGroup = null;
      selectMode = false;
      selectAnchor = null;
      selectEnd = null;
    }
    loading = false;
    model = msg.model;
    reconcileFocusGroup();
    render();
  }
  else if (msg.type === "loading") {
    loading = true;
    // A switch clears the old content immediately; reset baselines so the incoming render is treated fresh.
    if (msg.reason === "switch") { currentSessionId = null; lastCount = 0; }
    render();
  }
  else if (msg.type === "uiPrefs") {
    prefs = { railOpen: !!msg.railOpen, railWidth: msg.railWidth || 260 };
    applyLayout();
  }
  else if (msg.type === "settings") {
    settings = mergeSettings(msg.settings);
    applySettings();
    if (settingsOpen) {
      const stack = document.getElementById("stack");
      if (stack) renderSettingsPage(stack);
    }
  }
  else if (msg.type === "codeChanges") {
    ccCache[msg.turnId] = { files: msg.files || [] };
    if (ccOpen.has(msg.turnId)) render();
    else if (focusGroup && msg.turnId === groupScopeId(focusGroup.startId, focusGroup.endId)) render();
  }
  else if (msg.type === "fileDiff") {
    const key = msg.turnId + "::" + msg.uri;
    fileDiffCache[key] = { diff: msg.diff };
    if (fileDiffOpen.has(key)) render();
  }
  else if (msg.type === "reflection") {
    reflection = msg.turnId ? { turnId: msg.turnId } : null;
    render();
  }
  else if (msg.type === "explainStart") {
    explainState[msg.turnId] = { status: "streaming", text: "" };
    explainCollapsed.delete(msg.turnId);
    render();
  }
  else if (msg.type === "explainDelta") {
    const st = explainState[msg.turnId] || { status: "streaming", text: "" };
    st.status = "streaming";
    st.text = msg.text;
    explainState[msg.turnId] = st;
    // Update the streamed text node in place (no full re-render) so it doesn't flicker while typing.
    const body = document.getElementById("ex-body-" + msg.turnId);
    if (body) {
      body.hidden = false;
      body.textContent = msg.text;
      const wrap = body.parentElement;
      const sh = wrap && wrap.querySelector(".ex-shimmer");
      if (sh) sh.remove();
    } else render();
  }
  else if (msg.type === "explainDone") {
    explainState[msg.turnId] = {
      status: "done", text: msg.text || "", html: msg.html || "",
      partial: !!msg.partial, stale: !!msg.stale,
    };
    render();
  }
  else if (msg.type === "explainError") {
    const prev = explainState[msg.turnId] || {};
    explainState[msg.turnId] = { status: "error", text: prev.text || "", error: msg.state || {} };
    render();
  }
  else if (msg.type === "explainReset") {
    delete explainState[msg.turnId];
    render();
  }
});

// The enrichment bundle is deferred so it can't block this loading paint. When it's ready, re-render any
// already-shown content so answers get sanitized/highlighted (covers the fast-load race).
window.addEventListener("chatLandmarks:ready", function () { if (!loading) render(); });

// Show the loading state instantly on startup — the first session render may be many seconds away.
render();
vscode.postMessage({ type: "ready" });
`;
}
