import { clientScript } from "./client";

export interface ShellOptions {
  cspSource: string;
  nonce: string;
  /** webview URI of dist/webview-enrich.js */
  enrichScriptUri: string;
  /** webview URI of media/katex/katex.min.css */
  katexCssUri: string;
}

/**
 * The static webview shell: styles, layout containers, and the client script.
 * Turn data + UI prefs are delivered separately via postMessage.
 */
export function renderShellHtml(opts: ShellOptions): string {
  const { cspSource, nonce, enrichScriptUri, katexCssUri } = opts;
  const csp = [
    `default-src 'none'`,
    `style-src ${cspSource} 'unsafe-inline'`,
    `script-src 'nonce-${nonce}'`,
    `font-src ${cspSource}`,
    `img-src ${cspSource} data:`,
  ].join("; ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${katexCssUri}" />
  <style>${styles()}</style>
</head>
<body>
  <header class="topbar">
    <div class="titles">
      <span id="live" class="live" hidden data-tip="Copilot is still generating a response"><span class="live-dot"></span><span class="live-lbl">Generating&hellip;</span></span>
      <div id="session-picker" class="session-picker" data-tip="Double-click to switch session">
        <span id="session-title" class="title"></span>
        <span id="subtitle" class="subtitle"></span>
        <button id="session-picker-caret" class="picker-caret" data-tip="Switch session">&#9662;</button>
      </div>
    </div>
    <div class="toolbar">
      <button id="collapse-all" class="tool-btn" data-tip="Collapse all prompts">
        <span class="ico">&#8863;</span><span class="lbl">Collapse all</span>
      </button>
      <button id="expand-all" class="tool-btn" data-tip="Expand all prompts">
        <span class="ico">&#8862;</span><span class="lbl">Expand all</span>
      </button>
      <button id="group-start" class="tool-btn" data-tip="Group a range of turns \u2014 pick the first and last">
        <span class="ico"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M5.5 2.5H3.5v11h2M10.5 2.5h2v11h-2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="lbl">Group</span>
      </button>
      <button id="rail-toggle" class="tool-btn" data-tip="Show contents panel">
        <span class="ico">&#9776;</span><span class="lbl">Contents</span>
      </button>
    </div>
  </header>
  <div class="filterbar">
    <input id="filter-query" class="filter-input" type="text" placeholder="Filter this session\u2026" data-tip="Filter by prompt, answer, or bookmark name" />
    <label class="filter-toggle" data-tip="Show only bookmarked turns">
      <input id="filter-bookmarked" type="checkbox" /> <span>&#9733;<span class="lbl"> Bookmarked</span></span>
    </label>
  </div>
  <div id="notice" class="notice" hidden></div>
  <div id="focus-modebar" class="focus-modebar" hidden>
    <span class="focus-chip"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M5.5 2.5H3.5v11h2M10.5 2.5h2v11h-2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Group view</span>
    <div class="focus-modebar-title">
      <span id="focus-modebar-name" class="focus-modebar-name"></span>
      <span id="focus-modebar-sub" class="focus-modebar-sub"></span>
    </div>
    <button class="focus-exit" data-focusexit data-tip="Close this group and return to the full conversation">Close group <span class="focus-exit-x">&#10005;</span></button>
  </div>
  <div class="app">
    <main id="stack" class="stack"></main>
    <div id="splitter" class="splitter" hidden></div>
    <aside id="rail" class="rail" hidden>
      <div class="rail-header">
        <span class="rail-title">Contents</span>
        <span id="rail-collapse" class="rail-chevron" data-tip="Hide contents panel">&#8250;</span>
      </div>
      <div class="rail-tabs" role="tablist">
        <button id="tab-turns" class="rail-tab active" data-tab="turns">Turns <span id="tab-turns-count" class="rail-tab-count"></span></button>
        <button id="tab-groups" class="rail-tab" data-tab="groups">Groups <span id="tab-groups-count" class="rail-tab-count"></span></button>
      </div>
      <div id="turns-subbar" class="rail-subbar">
        <label class="toc-onlybm" data-tip="Show only bookmarked turns">
          <input id="toc-onlybm" type="checkbox" /> <span>&#9733; Saved only</span>
        </label>
      </div>
      <div id="rail-body" class="rail-body">
        <div id="toc-list" class="toc-zone"></div>
      </div>
    </aside>
  </div>
  <button id="new-pill" class="new-pill" hidden data-tip="Scroll to the newest turn">New turns &#8595;</button>
  <button id="gear" class="gear" data-tip="Chat LandMarks settings" aria-label="Settings">
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M9.1 4.4 8.6 2H7.4l-.5 2.4-.7.3-2-1.3-.9.8 1.3 2-.3.7L2 8.1v1.1l2.4.5.3.7-1.3 2 .8.9 2-1.3.7.3.5 2.4h1.1l.5-2.4.7-.3 2 1.3.9-.8-1.3-2 .3-.7 2.4-.5V7.4l-2.4-.5-.3-.7 1.3-2-.8-.9-2 1.3-.7-.3ZM8 10.5A2.5 2.5 0 1 1 8 5.5a2.5 2.5 0 0 1 0 5Z"/></svg>
  </button>
  <script nonce="${nonce}">${clientScript()}</script>
  <script nonce="${nonce}" defer src="${enrichScriptUri}"></script>
</body>
</html>`;
}

function styles(): string {
  return `
    :root { color-scheme: light dark; --rail-w: 260px; }
    /* Color contrast (settings): a global filter over the WHOLE view so every color shifts together —
       text, code, backgrounds, borders and the accent washes. Normal applies no filter, so it's exactly
       the editor theme.

       This MUST be theme-aware. The contrast() filter is symmetric around middle-grey, so it pushes every
       color AWAY from grey: toward white if it's already light, toward black if it's already dark. On a
       LIGHT theme that's exactly right — content is dark, so more contrast drives it toward black against
       the light background. But on a DARK theme the structural colors (borders, separators, dim text) sit
       BELOW middle-grey, so a plain contrast() bump would drag them toward black and they'd vanish into the
       dark background. So for dark themes we go brightness-forward instead: lift the dim lines/text toward
       WHITE (more visible) with only a gentle contrast() nudge, which keeps the editor background nearly
       put and keeps bright text crisp. VS Code marks the active theme with a body class (same signal
       enrich.ts uses): vscode-dark / vscode-high-contrast = dark. */

    /* Light themes (default): raise contrast by driving colors toward black on the light background. */
    body.contrast-low   { filter: contrast(0.78) saturate(0.72); }
    body.contrast-high  { filter: contrast(1.28) saturate(1.24); }
    body.contrast-extra { filter: contrast(1.6) saturate(1.5); }

    /* Dark themes: drive structural colors toward WHITE (brighter) so lines/text stand out instead of
       collapsing into the dark background. More specific, so these win over the light rules above. */
    body.vscode-dark.contrast-low,
    body.vscode-high-contrast.contrast-low   { filter: brightness(0.9) contrast(0.94) saturate(0.78); }
    body.vscode-dark.contrast-high,
    body.vscode-high-contrast.contrast-high  { filter: brightness(1.28) contrast(1.1) saturate(1.24); }
    body.vscode-dark.contrast-extra,
    body.vscode-high-contrast.contrast-extra { filter: brightness(1.6) contrast(1.18) saturate(1.5); }
    * { box-sizing: border-box; }
    body {
      margin: 0; height: 100vh; display: flex; flex-direction: column;
      font-family: var(--vscode-font-family); font-size: var(--vscode-font-size);
      color: var(--vscode-foreground); background: var(--vscode-editor-background);
    }

    /* ---- top bar / header ---- */
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 8px; min-width: 0;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.25));
    }
    .titles { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1 1 auto; overflow: hidden; }
    .session-picker {
      display: inline-flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1 1 auto;
      font: inherit; text-align: left;
      color: var(--vscode-foreground); background: transparent;
      border: 1px solid transparent; border-radius: 5px; padding: 2px 6px;
    }
    .session-picker:hover { border-color: var(--vscode-widget-border, rgba(128,128,128,0.3)); }
    .session-picker .picker-caret {
      font-size: 0.7em; opacity: 0.6; flex: 0 0 auto; align-self: center; cursor: pointer;
      font-family: inherit; color: inherit; background: transparent; border: none; padding: 2px 4px; border-radius: 4px;
    }
    .session-picker .picker-caret:hover { opacity: 1; background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.18)); }
    /* Title/subtitle are selectable text; switching sessions is via the caret or a double-click. */
    .title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; user-select: text; cursor: text; }
    .subtitle { font-size: 0.82em; opacity: 0.6; white-space: nowrap; flex: 0 0 auto; user-select: text; cursor: text; }
    .live {
      display: inline-flex; align-items: center; gap: 5px; flex: 0 0 auto;
      color: var(--vscode-charts-green, #89d185); font-size: 0.76em; font-weight: 600;
      padding: 2px 8px 2px 6px; border-radius: 20px;
      background: rgba(137,209,133,0.14); border: 1px solid rgba(137,209,133,0.4);
    }
    .live[hidden] { display: none; }
    .live-dot {
      width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto;
      background: var(--vscode-charts-green, #89d185); animation: genpulse 1.1s ease-in-out infinite;
    }
    .live-lbl { white-space: nowrap; }
    @keyframes genpulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.35; transform: scale(0.7); } }
    .toolbar { display: flex; gap: 6px; flex: 0 0 auto; }
    .tool-btn {
      display: inline-flex; align-items: center; gap: 5px;
      font: inherit; font-size: 0.82em;
      color: var(--vscode-button-secondaryForeground, var(--vscode-foreground));
      background: var(--vscode-button-secondaryBackground, transparent);
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
      border-radius: 5px; padding: 3px 8px; cursor: pointer; white-space: nowrap;
    }
    .tool-btn:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.15)); }
    .tool-btn .ico { font-size: 1.05em; line-height: 1; }
    .tool-btn .count { opacity: 0.7; }
    #rail-toggle.active { color: var(--vscode-textLink-foreground); border-color: var(--vscode-textLink-foreground); }
    #group-start.active { color: var(--vscode-charts-purple, #8850c4); border-color: var(--vscode-charts-purple, #8850c4); }

    /* ---- filter bar ---- */
    .filterbar {
      display: flex; align-items: center; gap: 10px; padding: 8px 8px; min-width: 0;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.25));
    }
    .filter-input {
      flex: 1 1 auto; min-width: 0; font: inherit; padding: 4px 8px; border-radius: 5px;
      color: var(--vscode-input-foreground); background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border, rgba(128,128,128,0.35));
    }
    .filter-input:focus { outline: 1px solid var(--vscode-focusBorder); }
    .filter-toggle { display: flex; align-items: center; gap: 4px; font-size: 0.85em; opacity: 0.85; white-space: nowrap; cursor: pointer; flex: 0 0 auto; }

    /* ---- notice ---- */
    .notice {
      padding: 8px 8px; font-size: 0.85em; line-height: 1.4;
      background: var(--vscode-inputValidation-warningBackground, rgba(226,192,141,0.2));
      border-bottom: 1px solid var(--vscode-inputValidation-warningBorder, rgba(226,192,141,0.5));
    }
    .notice[hidden] { display: none; }

    /* ---- app split ---- */
    .app { display: flex; flex: 1 1 auto; min-height: 0; min-width: 0; position: relative; }
    .stack { flex: 1 1 auto; min-width: 0; padding: 12px 8px; display: flex; flex-direction: column; gap: 8px; overflow-y: auto; overflow-x: hidden; }
    /* Custom scrollbars: classic (non-overlay) so they reserve their own gutter and never float ON TOP of
       the cards / their top-right buttons (the macOS default overlay scrollbar did, blocking clicks). The
       transparent border + padding-box clip give the thumb breathing room from the content. */
    .stack::-webkit-scrollbar, .rail-body::-webkit-scrollbar { width: 12px; }
    .stack::-webkit-scrollbar-track, .rail-body::-webkit-scrollbar-track { background: transparent; }
    .stack::-webkit-scrollbar-thumb, .rail-body::-webkit-scrollbar-thumb {
      background: var(--vscode-scrollbarSlider-background, rgba(128,128,128,0.4));
      border: 3px solid transparent; background-clip: padding-box; border-radius: 7px;
    }
    .stack::-webkit-scrollbar-thumb:hover, .rail-body::-webkit-scrollbar-thumb:hover {
      background: var(--vscode-scrollbarSlider-hoverBackground, rgba(128,128,128,0.6));
    }
    .stack::-webkit-scrollbar-thumb:active, .rail-body::-webkit-scrollbar-thumb:active {
      background: var(--vscode-scrollbarSlider-activeBackground, rgba(128,128,128,0.8));
    }
    .splitter { flex: 0 0 6px; cursor: col-resize; background: transparent; position: relative; }
    .splitter[hidden] { display: none; }
    .splitter::before { content: ""; position: absolute; inset: 0 2px; background: var(--vscode-widget-border, rgba(128,128,128,0.25)); }
    .splitter:hover::before, .splitter.dragging::before { background: var(--vscode-focusBorder); }
    .rail {
      flex: 0 0 var(--rail-w); width: var(--rail-w); min-width: 0; display: flex; flex-direction: column; overflow: hidden;
      border-left: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.25));
    }
    .rail[hidden] { display: none; }
    .rail.overlay {
      position: absolute; right: 0; top: 0; bottom: 0; z-index: 6;
      background: var(--vscode-editor-background);
      box-shadow: -4px 0 14px var(--vscode-widget-shadow, rgba(0,0,0,0.36));
    }
    .rail-header {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 9px 10px; font-weight: 600; font-size: 0.8em; letter-spacing: 0.03em;
      text-transform: uppercase; opacity: 0.85;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2));
    }
    .rail-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rail-chevron { cursor: pointer; opacity: 0.7; font-size: 1.2em; line-height: 1; flex: 0 0 auto; }
    .rail-chevron:hover { opacity: 1; }
    /* Turns / Groups tab bar */
    .rail-tabs {
      display: flex; flex: 0 0 auto; padding: 0 6px; gap: 2px;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2));
    }
    .rail-tab {
      flex: 1 1 0; font: inherit; font-size: 0.82em; cursor: pointer; padding: 7px 4px; margin-bottom: -1px;
      color: var(--vscode-foreground); background: transparent; border: none;
      border-bottom: 2px solid transparent; opacity: 0.65;
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    }
    .rail-tab:hover { opacity: 0.9; }
    .rail-tab.active { opacity: 1; font-weight: 600; border-bottom-color: var(--vscode-focusBorder); }
    .rail-tab-count {
      font-size: 0.85em; padding: 0 5px; border-radius: 8px; font-weight: 600;
      background: var(--vscode-badge-background, rgba(128,128,128,0.25)); color: var(--vscode-badge-foreground);
    }
    .rail-tab-count:empty { display: none; }
    .rail-subbar {
      flex: 0 0 auto; padding: 6px 12px; border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.14));
    }
    .rail-subbar[hidden] { display: none; }
    .toc-onlybm { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; opacity: 0.75; font-size: 0.82em; }
    .toc-onlybm:hover { opacity: 1; }
    .toc-onlybm input { margin: 0; cursor: pointer; }
    .toc-onlybm span { color: var(--vscode-charts-yellow, #e2c08d); }
    .rail-body { overflow-y: auto; overflow-x: hidden; flex: 1 1 auto; padding: 4px 0; }
    .toc-zone { display: flex; flex-direction: column; }
    .rail-empty { opacity: 0.6; font-size: 0.85em; padding: 6px 12px 12px; line-height: 1.4; }
    /* Saved zone rows (bookmarks + groups) */
    .rail-row {
      display: flex; align-items: flex-start; gap: 8px;
      padding: 6px 10px; cursor: pointer; min-width: 0;
    }
    .rail-row:hover { background: var(--vscode-list-hoverBackground, rgba(128,128,128,0.12)); }
    .rail-star { color: var(--vscode-charts-yellow, #e2c08d); font-size: 0.9em; line-height: 1.5; flex: 0 0 auto; }
    .rail-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
    .rail-name {
      font-size: 0.86em; font-weight: 700; line-height: 1.35; min-width: 0;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .rail-name.unnamed { font-weight: 400; opacity: 0.9; }
    .rail-sub {
      font-size: 0.78em; opacity: 0.55; line-height: 1.3; min-width: 0;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .rail-badge {
      font-size: 0.64em; font-weight: 700; letter-spacing: 0.03em; flex: 0 0 auto; margin-top: 2px;
      padding: 1px 5px; border-radius: 7px; text-transform: uppercase;
      background: var(--vscode-badge-background, rgba(128,128,128,0.25)); color: var(--vscode-badge-foreground);
    }
    .rail-actions { display: none; gap: 8px; flex: 0 0 auto; padding-top: 1px; }
    .rail-row:hover .rail-actions { display: flex; }
    .rail-btn { cursor: pointer; opacity: 0.7; }
    .rail-btn:hover { opacity: 1; }
    /* All-turns list rows */
    .toc-row {
      display: flex; align-items: baseline; gap: 7px; min-width: 0;
      padding: 4px 12px; cursor: pointer;
    }
    .toc-row:hover { background: var(--vscode-list-hoverBackground, rgba(128,128,128,0.1)); }
    .toc-no { font-size: 0.68em; opacity: 0.4; flex: 0 0 auto; min-width: 1.6em; text-align: right; }
    .toc-snip {
      font-size: 0.82em; line-height: 1.35; min-width: 0; flex: 1 1 auto;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.9;
    }
    .toc-row.bm .toc-snip { opacity: 1; }
    .toc-marks { flex: 0 0 auto; display: inline-flex; gap: 6px; align-items: center; }
    .toc-mk-edit { display: inline-flex; opacity: 0.6; }
    .toc-star { cursor: pointer; flex: 0 0 auto; font-size: 0.86em; line-height: 1; }
    .toc-star.on { color: var(--vscode-charts-yellow, #e2c08d); }
    .toc-star.off { opacity: 0; }
    .toc-row:hover .toc-star.off { opacity: 0.5; }
    .toc-star.off:hover { opacity: 0.95; }
    /* main-screen group selection mode (create a group by picking a range of real prompt cards) */
    .select-banner {
      position: sticky; top: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between;
      gap: 12px; flex-wrap: wrap; margin: -4px -4px 8px; padding: 10px 14px; border-radius: 8px;
      background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
      border: 1px solid var(--vscode-charts-purple, #8850c4);
      box-shadow: 0 2px 10px var(--vscode-widget-shadow, rgba(0,0,0,0.25));
    }
    .select-msg { display: inline-flex; align-items: center; gap: 8px; font-size: 0.9em; min-width: 0; }
    .select-ico { color: var(--vscode-charts-purple, #8850c4); display: inline-flex; }
    .select-actions { display: inline-flex; align-items: center; gap: 8px; flex: 0 0 auto; }
    .select-go {
      font: inherit; font-size: 0.86em; cursor: pointer; padding: 5px 12px; border-radius: 5px;
      color: var(--vscode-button-foreground); background: var(--vscode-button-background); border: 1px solid transparent;
    }
    .select-go:hover:not(:disabled) { background: var(--vscode-button-hoverBackground, var(--vscode-button-background)); }
    .select-go:disabled { opacity: 0.5; cursor: default; }
    .select-cancel {
      font: inherit; font-size: 0.86em; cursor: pointer; padding: 5px 10px; border-radius: 5px; color: inherit;
      background: transparent; border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
    }
    .select-cancel:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.15)); }
    /* while selecting: every card is a click target; hide per-card controls; highlight the chosen range */
    .stack.selecting .turn { cursor: pointer; }
    .stack.selecting .turn .star,
    .stack.selecting .turn .collapse-btn,
    .stack.selecting .turn .cc-glyph { display: none !important; }
    .stack.selecting .turn .cloud { transition: background 0.08s ease; }
    .stack.selecting .turn:not(.sel) { opacity: 0.72; }
    .turn.sel .cloud {
      background: var(--vscode-list-activeSelectionBackground, rgba(136,80,196,0.22));
      outline: 2px solid var(--vscode-charts-purple, #8850c4); outline-offset: -2px;
    }
    /* ---- group focus view: a distinct-but-calm scoped mode ---- */
    /* persistent mode bar (never scrolls): always tells you you're in a group and how to leave */
    .focus-modebar {
      flex: 0 0 auto; display: flex; align-items: center; gap: 10px; min-width: 0;
      padding: 7px 12px; color: var(--vscode-foreground);
      background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
    }
    .focus-modebar[hidden] { display: none; }
    .focus-chip {
      display: inline-flex; align-items: center; gap: 5px; flex: 0 0 auto;
      font-size: 0.72em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
      padding: 3px 9px; border-radius: 20px; white-space: nowrap;
      color: var(--vscode-charts-purple, #8850c4); background: rgba(136,80,196,0.14);
    }
    .focus-modebar-title { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; line-height: 1.25; }
    .focus-modebar-name { font-weight: 700; font-size: 0.9em; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .focus-modebar-sub { font-size: 0.74em; opacity: 0.6; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .focus-exit {
      display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; white-space: nowrap;
      font: inherit; font-size: 0.82em; font-weight: 600; cursor: pointer;
      padding: 5px 11px; border-radius: 6px; color: inherit;
      background: transparent; border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.4));
    }
    .focus-exit:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.15)); }
    .focus-exit-x { font-size: 0.9em; opacity: 0.7; }
    /* mild ambient wash so peripheral vision registers the mode (kept subtle, no hard rails) */
    .stack.focus-mode {
      background: linear-gradient(180deg, rgba(136,80,196,0.09), rgba(136,80,196,0.02));
    }
    /* the aggregate-tools super-card (Explain / changed files / show-in-editor for the whole group).
       flex:0 0 auto is REQUIRED: without it the flex column can shrink this card (its overflow lets it),
       clipping a tall group Explanation and killing scroll. */
    .focus-head {
      flex: 0 0 auto;
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.35)); border-radius: 10px; margin-bottom: 10px;
      background: var(--vscode-editor-background); min-width: 0;
    }
    .focus-head-label {
      font-size: 0.7em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
      opacity: 0.55; padding: 9px 12px 0;
    }
    .focus-body { padding: 6px 12px 8px; min-width: 0; }
    .focus-members-label {
      font-size: 0.72em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
      opacity: 0.5; margin: 4px 2px 8px; display: flex; align-items: center; gap: 8px; flex: 0 0 auto;
    }
    .focus-members-label::after { content: ""; flex: 1 1 auto; height: 1px; background: var(--vscode-widget-border, rgba(128,128,128,0.3)); }

    /* ---- turn card ---- */
    .turn { min-width: 0; }
    .cloud {
      position: relative; min-width: 0;
      background: var(--vscode-input-background, var(--vscode-editorWidget-background));
      border: 1px solid var(--vscode-input-border, var(--vscode-widget-border, rgba(128,128,128,0.25)));
      border-radius: 10px; padding: 9px 12px; cursor: pointer;
      transition: border-color 0.1s ease;
    }
    .cloud:hover { border-color: var(--vscode-focusBorder); }
    .turn.expanded .cloud { cursor: default; }
    .turn.bookmarked .cloud { border-left: 3px solid var(--vscode-charts-yellow, #e2c08d); }
    .turn.generating .cloud { border-left: 3px solid var(--vscode-charts-green, #89d185); }
    .gen-badge {
      display: flex; width: fit-content; max-width: calc(100% - 26px);
      align-items: center; gap: 5px; margin-bottom: 5px;
      font-size: 0.72em; font-weight: 600; color: var(--vscode-charts-green, #89d185);
      padding: 2px 8px 2px 6px; border-radius: 20px; background: rgba(137,209,133,0.13);
    }
    .turn.expanded .cloud > .gen-badge { max-width: calc(100% - 50px); }
    /* The top-right cluster (glyph/star/close) only overlaps the FIRST rows; reserve space there,
       not on the whole card, so the answer + code-changes use the full width (esp. when narrow).
       The label + gen-badge instead cap their own width (below) so their pill boxes never slide
       under the star. */
    .cloud > .prompt, .cloud > .detail { padding-right: 22px; }
    .turn.changed-code:not(.expanded) .cloud > .prompt { padding-right: 44px; }
    .turn.expanded .cloud > .prompt, .turn.expanded .cloud > .detail { padding-right: 44px; }
    .star {
      position: absolute; top: 7px; right: 8px; cursor: pointer; opacity: 0; font-size: 1.05em; line-height: 1;
      transition: opacity 0.1s ease; z-index: 4;
    }
    .cloud:hover .star { opacity: 0.55; }
    .star:hover { opacity: 1 !important; }
    .star.on { opacity: 1; color: var(--vscode-charts-yellow, #e2c08d); }
    .turn.expanded .star { right: 32px; }
    .collapse-btn {
      position: absolute; top: 6px; right: 7px; cursor: pointer; opacity: 0.6;
      display: inline-flex; line-height: 1; color: var(--vscode-foreground);
      padding: 2px; border-radius: 4px; z-index: 4;
    }
    .collapse-btn:hover { opacity: 1; background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.15)); }
    .turn-no-inline { opacity: 0.65; }
    .label {
      display: flex; align-items: baseline; width: fit-content; max-width: calc(100% - 26px);
      font-weight: 700; margin-bottom: 6px; padding: 2px 8px; border-radius: 4px;
      background: var(--vscode-textBlockQuote-background, rgba(226,192,141,0.16));
      color: var(--vscode-foreground); overflow-wrap: anywhere;
    }
    .turn.expanded .cloud > .label { max-width: calc(100% - 50px); }
    .label .lstar { margin-right: 5px; color: var(--vscode-charts-yellow, #e2c08d); flex: 0 0 auto; }
    .label .label-text { min-width: 0; overflow-wrap: anywhere; }
    /* The name box isn't a pointer; only the text itself shows a text cursor (double-click still renames). */
    .label[data-editlabel] { cursor: default; }
    .label[data-editlabel] .label-text { cursor: text; }
    .prompt {
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
      overflow: hidden; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; line-height: 1.4;
    }
    .turn.expanded .prompt { display: block; overflow: visible; }
    .detail {
      margin: 8px 0 2px; font-size: 0.74em; opacity: 0.6; overflow-wrap: anywhere;
    }
    .detail .dot { opacity: 0.5; margin: 0 2px; }
    .answer {
      margin-top: 8px; padding-top: 10px; cursor: auto; min-width: 0;
      border-top: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2));
    }
    .answer-body.muted { opacity: 0.6; font-style: italic; }
    .answer .md { line-height: 1.5; overflow-wrap: anywhere; }
    .answer .md p { margin: 0.4em 0; }
    .answer .md h1, .answer .md h2, .answer .md h3, .answer .md h4 { margin: 0.6em 0 0.3em; line-height: 1.3; }
    .answer .md h1 { font-size: 1.3em; } .answer .md h2 { font-size: 1.18em; } .answer .md h3 { font-size: 1.06em; }
    .answer .md ul, .answer .md ol { margin: 0.4em 0; padding-left: 1.4em; }
    .answer .md li { margin: 0.15em 0; }
    .answer .md a { color: var(--vscode-textLink-foreground); text-decoration: none; }
    .answer .md a:hover { text-decoration: underline; }
    .answer .md blockquote {
      margin: 0.5em 0; padding: 2px 10px; opacity: 0.85;
      border-left: 3px solid var(--vscode-widget-border, rgba(128,128,128,0.4));
    }
    .answer .md hr { border: none; border-top: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3)); margin: 0.8em 0; }
    .answer .md table { border-collapse: collapse; margin: 0.5em 0; display: block; overflow-x: auto; max-width: 100%; }
    .answer .md th, .answer .md td {
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3)); padding: 4px 8px; text-align: left;
    }
    .answer .md th { background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.12)); }
    .answer pre {
      background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.12));
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2));
      border-radius: 6px; padding: 8px 10px; overflow-x: auto; max-width: 100%;
      font-family: var(--vscode-editor-font-family, monospace); font-size: 0.9em;
    }
    .answer code {
      font-family: var(--vscode-editor-font-family, monospace);
      background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.12));
      border-radius: 4px; padding: 0 4px; overflow-wrap: anywhere;
    }
    .answer pre code { background: none; padding: 0; white-space: pre; }
    /* ---- file-action groups (Reviewed / Updated) ---- */
    .fa-group {
      margin: 6px 0; border-left: 2px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
      padding-left: 8px;
    }
    .fa-head {
      display: flex; align-items: center; gap: 6px; cursor: pointer; list-style: none;
      font-size: 0.88em; opacity: 0.8; padding: 2px 0; user-select: none;
    }
    .fa-head::-webkit-details-marker { display: none; }
    .fa-caret { font-size: 0.8em; opacity: 0.6; transition: transform 0.12s ease; }
    details.fa-group[open] > summary .fa-caret { transform: rotate(90deg); }
    .fa-rows { margin-top: 2px; }
    .fa-solo { margin: 4px 0; }
    .fa-row {
      display: flex; align-items: center; gap: 7px; padding: 3px 0; min-width: 0;
      font-size: 0.9em;
    }
    .fa-ico { flex: 0 0 auto; display: inline-flex; opacity: 0.65; }
    .fa-verb { flex: 0 0 auto; opacity: 0.8; }

    .reasoning { margin: 6px 0; opacity: 0.85; }
    .reasoning summary { cursor: pointer; font-size: 0.85em; opacity: 0.75; }
    .reasoning-body {
      margin-top: 6px; padding: 8px 10px; font-size: 0.9em; overflow-wrap: anywhere;
      border-left: 2px solid var(--vscode-widget-border, rgba(128,128,128,0.3)); opacity: 0.85;
    }

    /* Divider marking a folded system-initiated follow-up (terminal completion / "may need input"). */
    .followup {
      display: flex; align-items: center; gap: 6px; min-width: 0;
      margin: 12px 0 6px; padding-top: 8px;
      border-top: 1px dashed var(--vscode-widget-border, rgba(128,128,128,0.3));
      font-size: 0.82em; opacity: 0.72;
    }
    .followup .fu-ico { flex: 0 0 auto; opacity: 0.85; }
    .followup .fu-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .followup .fu-label code {
      font-size: 0.95em; padding: 0 3px; border-radius: 3px;
      background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.12));
    }

    mark { background: var(--vscode-editor-findMatchHighlightBackground, rgba(234,192,32,0.4)); color: inherit; border-radius: 2px; }

    /* ---- custom tooltip ---- */
    .cl-tip {
      position: fixed; z-index: 50; pointer-events: none; opacity: 0;
      transition: opacity 0.08s ease; max-width: 260px; white-space: normal;
      padding: 3px 8px; border-radius: 4px; font-size: 0.82em; line-height: 1.35;
      background: var(--vscode-editorHoverWidget-background, #252526);
      color: var(--vscode-editorHoverWidget-foreground, var(--vscode-foreground));
      border: 1px solid var(--vscode-editorHoverWidget-border, var(--vscode-widget-border, rgba(128,128,128,0.35)));
      box-shadow: 0 2px 8px var(--vscode-widget-shadow, rgba(0,0,0,0.3));
    }
    .cl-tip.show { opacity: 1; }

    /* ---- rich content: code highlight (theme-aware), mermaid, math ---- */
    .answer pre code.hljs { display: block; }
    .hljs-comment, .hljs-quote { color: var(--vscode-descriptionForeground); font-style: italic; }
    .hljs-keyword, .hljs-selector-tag, .hljs-built_in, .hljs-name, .hljs-tag { color: var(--vscode-debugTokenExpression-name, #569cd6); }
    .hljs-string, .hljs-title, .hljs-section, .hljs-attribute, .hljs-literal, .hljs-template-tag, .hljs-template-variable, .hljs-type, .hljs-addition { color: var(--vscode-debugTokenExpression-string, #ce9178); }
    .hljs-number, .hljs-symbol, .hljs-bullet, .hljs-meta, .hljs-link { color: var(--vscode-debugTokenExpression-number, #b5cea8); }
    .hljs-variable, .hljs-params, .hljs-attr, .hljs-property { color: var(--vscode-debugTokenExpression-value, var(--vscode-foreground)); }
    .hljs-function .hljs-title, .hljs-title.function_ { color: var(--vscode-symbolIcon-functionForeground, #dcdcaa); }
    .hljs-deletion { color: var(--vscode-gitDecoration-deletedResourceForeground, #f14c4c); }
    .hljs-emphasis { font-style: italic; }
    .hljs-strong { font-weight: 700; }
    .mermaid-diagram {
      margin: 0.6em 0; padding: 8px; text-align: center; overflow-x: auto; max-width: 100%;
      background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.08)); border-radius: 6px;
    }
    .mermaid-diagram svg { max-width: 100%; height: auto; }
    .answer .katex { font-size: 1.05em; }
    .answer .katex-display { overflow-x: auto; overflow-y: hidden; padding: 2px 0; }

    /* footnotes */
    .answer .footnotes { font-size: 0.88em; opacity: 0.85; border-top: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.25)); margin-top: 10px; padding-top: 6px; }
    .answer .footnote-ref a, .answer .footnote-backref { color: var(--vscode-textLink-foreground); text-decoration: none; }

    /* ---- states ---- */
    .no-matches { opacity: 0.6; padding: 20px; text-align: center; font-style: italic; }
    .empty {
      opacity: 0.7; padding: 24px; text-align: center;
      border: 1px dashed var(--vscode-widget-border, rgba(128,128,128,0.35)); border-radius: 10px;
    }
    .diag { margin-top: 14px; text-align: left; opacity: 0.85; }
    .diag summary { cursor: pointer; font-size: 0.82em; }
    .diag pre {
      margin-top: 8px; padding: 8px 10px; font-size: 0.75em; line-height: 1.4;
      white-space: pre-wrap; word-break: break-all;
      background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.12)); border-radius: 6px;
    }
    /* ---- loading state (shown while a session loads; large first loads can take a while) ---- */
    .loading { padding: 14px 4px; display: flex; flex-direction: column; gap: 12px; }
    .loading-head {
      display: flex; align-items: center; gap: 9px; font-size: 0.86em; opacity: 0.75; padding: 2px 4px 6px;
    }
    .loading-spinner {
      width: 15px; height: 15px; flex: 0 0 auto; border-radius: 50%;
      border: 2px solid var(--vscode-foreground); border-right-color: transparent; opacity: 0.5;
      animation: exspin 0.8s linear infinite;
    }
    @keyframes exspin { to { transform: rotate(360deg); } }
    .skel-card {
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.22)); border-radius: 10px;
      padding: 11px 13px; display: flex; flex-direction: column; gap: 9px;
    }
    .skel-line {
      height: 10px; border-radius: 5px;
      background-color: rgba(128,128,128,0.14);
      background-image: linear-gradient(100deg, transparent 0%, transparent 40%,
        rgba(128,128,128,0.28) 50%, transparent 60%, transparent 100%);
      background-size: 256% 100%;
      animation: extextsweep 1.7s linear infinite;
    }
    .skel-line.short { width: 45%; }
    .skel-line.mid { width: 72%; }
    /* ---- collapsible long prompt / long answer (keep the card compact) ---- */
    .clampable { position: relative; }
    /* These MUST out-specify the .turn.expanded .prompt overflow:visible rule (0,0,3,0), otherwise the
       text paints past the clamp box and covers the toggle button. Hence the extra qualifying classes. */
    .turn.expanded .prompt.clampable.clamped {
      display: block; overflow: hidden; max-height: 84px;
    }
    .answer .answer-body.clampable.clamped {
      display: block; overflow: hidden; max-height: 240px;
    }
    /* Fade only over the clamped content (not the button, which sits below). */
    .prompt.clampable.clamped::after, .answer-body.clampable.clamped::after {
      content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 30px; pointer-events: none;
      background: linear-gradient(to bottom, transparent, var(--vscode-input-background, var(--vscode-editorWidget-background)));
    }
    .clamp-toggle {
      display: inline-block; margin: 5px 0 2px; padding: 2px 9px; font: inherit; font-size: 0.8em;
      cursor: pointer; border-radius: 5px; background: transparent;
      color: var(--vscode-textLink-foreground); border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
    }
    .clamp-toggle:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.14)); border-color: var(--vscode-focusBorder); }
    .clamp-toggle[hidden] { display: none; }
    .new-pill {
      position: fixed; bottom: 18px; left: 40%; transform: translateX(-50%);
      z-index: 5; font: inherit; font-size: 0.82em; cursor: pointer;
      padding: 5px 12px; border-radius: 14px; border: none;
      color: var(--vscode-button-foreground); background: var(--vscode-button-background);
      box-shadow: 0 2px 8px var(--vscode-widget-shadow, rgba(0,0,0,0.3));
    }
    .new-pill[hidden] { display: none; }

    /* ---- responsive: condense when narrow ---- */
    body.narrow .topbar, body.narrow .filterbar { padding-left: 6px; padding-right: 6px; }
    body.narrow .stack { padding: 8px 6px; }
    body.narrow .tool-btn { padding: 3px 6px; }
    body.narrow .filter-toggle .lbl { display: none; }
    body.narrow .subtitle { display: none; }
    /* Condense secondary buttons first; the Contents label survives longest (it's the key nav). */
    body.narrow #collapse-all .lbl, body.narrow #expand-all .lbl, body.narrow #group-start .lbl { display: none; }
    body.tight #rail-toggle .lbl { display: none; }
    /* At the thinnest widths the "Generating…" pill shrinks to its dot so it never crowds/overlaps the toolbar. */
    body.tight .live-lbl { display: none; }
    body.tight .live { padding: 3px 6px; }

    /* ---- settings gear + full-view settings page (V5) ---- */
    .gear {
      position: fixed; left: 10px; bottom: 10px; z-index: 30;
      width: 26px; height: 26px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
      border-radius: 50%; cursor: pointer; opacity: 0.55;
      color: var(--vscode-foreground);
      background: var(--vscode-editorWidget-background, rgba(128,128,128,0.08));
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
    }
    .gear:hover { opacity: 1; background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.18)); }
    .gear[hidden] { display: none; }
    body.settings-open .filterbar,
    body.settings-open .toolbar,
    body.settings-open #focus-modebar,
    body.settings-open #rail,
    body.settings-open #splitter,
    body.settings-open #new-pill,
    body.settings-open #gear { display: none; }
    .settings-page { max-width: 720px; margin: 0 auto; padding: 6px 2px 40px; }
    .settings-head {
      display: flex; align-items: center; gap: 10px; margin: 4px 0 14px;
      position: sticky; top: 0; z-index: 2;
      background: var(--vscode-editor-background); padding: 8px 0;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.25));
    }
    .settings-head h1 { font-size: 1.15em; font-weight: 700; margin: 0; flex: 1 1 auto; }
    .settings-close {
      display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 6px; cursor: pointer;
      background: transparent; color: var(--vscode-foreground);
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.4)); font-size: 0.86em;
    }
    .settings-close:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.15)); }
    .settings-section { margin: 0 0 26px; }
    .settings-section > h2 {
      font-size: 1em; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;
      color: var(--vscode-foreground); opacity: 1;
      margin: 0 0 12px; padding: 2px 0 7px 10px;
      border-bottom: 2px solid var(--vscode-focusBorder, var(--vscode-charts-blue, #4a9eff));
      border-left: 3px solid var(--vscode-focusBorder, var(--vscode-charts-blue, #4a9eff));
    }
    .set-row {
      display: flex; align-items: flex-start; gap: 14px; padding: 9px 2px; min-width: 0;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.1));
    }
    .set-row:last-child { border-bottom: none; }
    .set-text { flex: 1 1 auto; min-width: 0; }
    .set-label { font-size: 0.94em; font-weight: 600; }
    .set-desc { font-size: 0.82em; opacity: 0.7; margin-top: 2px; }
    .set-control { flex: 0 0 auto; display: flex; align-items: center; }
    .set-subhead {
      font-size: 0.8em; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
      color: var(--vscode-foreground); opacity: 0.95;
      margin: 20px 2px 6px; padding-bottom: 5px;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.28));
    }
    .settings-section > h2 + .set-subhead { margin-top: 6px; }
    /* toggle switch */
    .set-switch { position: relative; display: inline-block; width: 34px; height: 18px; flex: 0 0 auto; cursor: pointer; }
    .set-switch input { position: absolute; opacity: 0; width: 0; height: 0; }
    .set-switch .track {
      position: absolute; inset: 0; border-radius: 20px; transition: background 0.12s ease;
      background: var(--vscode-checkbox-background, rgba(128,128,128,0.35));
      border: 1px solid var(--vscode-checkbox-border, var(--vscode-widget-border, rgba(128,128,128,0.4)));
    }
    .set-switch .knob {
      position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%;
      background: var(--vscode-foreground); opacity: 0.85; transition: transform 0.12s ease;
    }
    .set-switch input:checked + .track { background: var(--vscode-button-background, #3a7bd5); border-color: transparent; }
    .set-switch input:checked + .track + .knob { transform: translateX(16px); opacity: 1; background: var(--vscode-button-foreground, #fff); }
    /* segmented control (dials + startup + accent) */
    .seg { display: inline-flex; border-radius: 6px; overflow: hidden; border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.4)); }
    .seg button {
      padding: 4px 11px; border: none; cursor: pointer; font-size: 0.83em;
      background: transparent; color: var(--vscode-foreground);
      border-left: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.25));
    }
    .seg button:first-child { border-left: none; }
    .seg button:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.14)); }
    .seg button.seg-on { background: var(--vscode-button-background, #3a7bd5); color: var(--vscode-button-foreground, #fff); }
    .settings-foot { margin-top: 26px; display: flex; justify-content: flex-end; }
    .set-reset {
      padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 0.86em;
      background: transparent; color: var(--vscode-foreground);
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.45));
    }
    .set-reset:hover {
      background: var(--vscode-inputValidation-errorBackground, rgba(224,108,117,0.15));
      border-color: var(--vscode-inputValidation-errorBorder, rgba(224,108,117,0.5));
    }
    body.narrow .set-row { flex-wrap: wrap; gap: 8px; }

    /* ---- tool/action rows (Copilot-style) ---- */
    .tool-item {
      margin: 4px 0; border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.22));
      border-radius: 6px; background: var(--vscode-editorWidget-background, rgba(128,128,128,0.05));
      overflow: hidden; min-width: 0;
    }
    .tool-sum {
      display: flex; align-items: center; gap: 7px; padding: 5px 9px; min-width: 0;
      font-size: 0.9em; list-style: none; cursor: default;
    }
    details.tool-item > summary.tool-sum { cursor: pointer; }
    details.tool-item > summary.tool-sum::-webkit-details-marker { display: none; }
    details.tool-item[open] > summary .tool-caret { transform: rotate(90deg); }
    .tool-caret { margin-left: auto; font-size: 0.8em; opacity: 0.55; transition: transform 0.12s ease; flex: 0 0 auto; }
    .tool-ico { flex: 0 0 auto; display: inline-flex; opacity: 0.75; color: var(--vscode-descriptionForeground, var(--vscode-foreground)); }
    .tool-ico-edit { color: var(--vscode-charts-blue, #4a9eff); }
    .tool-ico-run { color: var(--vscode-charts-purple, #b180d7); }
    .tool-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tool-title p { margin: 0; display: inline; }
    .tool-body {
      border-top: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2));
      padding: 6px 9px; background: var(--vscode-editor-background);
    }
    .tool-pre { margin: 0; overflow-x: auto; }
    .tool-pre code {
      font-family: var(--vscode-editor-font-family, ui-monospace, monospace);
      font-size: var(--vscode-editor-font-size, 12px);
    }

    /* ---- file / symbol reference pills (Copilot-style) ---- */
    .file-pill {
      display: inline-flex; align-items: center; gap: 5px; vertical-align: baseline;
      padding: 1px 7px 1px 5px; margin: 0 1px; border-radius: 4px; cursor: pointer;
      font-size: 0.9em; line-height: 1.45; max-width: 100%;
      background: var(--vscode-editorWidget-background, rgba(128,128,128,0.1));
      color: var(--vscode-foreground);
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.22));
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .file-pill:hover {
      background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.2));
      border-color: var(--vscode-focusBorder, rgba(128,128,128,0.45));
      text-decoration: none;
    }
    .file-pill-ico { flex: 0 0 auto; display: inline-flex; align-items: center; }
    .file-pill-ico svg { display: block; }
    .sym-pill {
      font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 0.85em;
      background: var(--vscode-textCodeBlock-background, rgba(128,128,128,0.14));
    }
    /* colored language badges */
    .lang-ico {
      flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
      min-width: 14px; height: 14px; padding: 0 2px; border-radius: 3px;
      font-size: 8px; font-weight: 700; line-height: 1; letter-spacing: -0.2px;
      font-family: var(--vscode-font-family, sans-serif);
    }
    .lang-ts { background: #3178c6; color: #fff; }
    .lang-js { background: #f7df1e; color: #000; }
    .lang-go { background: #00add8; color: #fff; }
    .lang-c { background: #5c6bc0; color: #fff; }
    .lang-cpp { background: #00599c; color: #fff; }
    .lang-cs { background: #68217a; color: #fff; }
    .lang-kt { background: #7f52ff; color: #fff; }
    .lang-java { background: #e76f00; color: #fff; }
    .lang-rs { background: #dea584; color: #000; }
    .lang-php { background: #777bb4; color: #fff; }
    .lang-rb { background: #cc342d; color: #fff; }
    .lang-swift { background: #f05138; color: #fff; }
    .lang-sql { background: #0891b2; color: #fff; }
    .lang-yaml { background: #cb171e; color: #fff; }
    .lang-sh { background: #4eaa25; color: #fff; }

    /* ---- code changes (v2) — reflection bar + cards ---- */
    .cc-glyph {
      position: absolute; top: 8px; right: 26px; display: inline-flex; align-items: center;
      opacity: 0.75; pointer-events: auto;
      color: var(--vscode-descriptionForeground, var(--vscode-foreground));
    }
    .cc-glyph:hover { opacity: 1; }
    .turn.expanded .cc-glyph { display: none; }
    /* The block sits above the answer as a calm, self-contained panel. */
    /* unified action toolbar (v3): compact launchers for Explain + code changes */
    .card-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0 10px; }
    .ctool {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px; font: inherit; font-size: 0.82em;
      padding: 4px 10px; line-height: 1.35; border-radius: 6px; cursor: pointer; min-width: 0; color: var(--vscode-foreground);
      background: var(--vscode-button-secondaryBackground, transparent);
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.28));
    }
    .ctool:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.16)); }
    .ctool[disabled] { opacity: 0.5; cursor: default; }
    .ctool svg { flex: 0 0 auto; }
    .ctool-lbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .ctool-count {
      font-variant-numeric: tabular-nums; border-radius: 8px; padding: 0 6px;
      background: var(--vscode-badge-background, rgba(128,128,128,0.25)); color: var(--vscode-badge-foreground, inherit);
    }
    .ctool-on { border-color: var(--vscode-focusBorder); background: var(--vscode-inputOption-activeBackground, rgba(128,128,128,0.16)); }
    /* Show in editor — an important (secondary to Explain) action, in the theme's accent blue so it reads
       clearly and isn't overlooked. Theme-driven, so it stays legible in light + dark. */
    .ctool-editor {
      color: var(--vscode-button-foreground); font-weight: 600;
      background: var(--vscode-button-background); border-color: var(--vscode-button-background);
      transition: filter 0.1s ease, box-shadow 0.1s ease;
    }
    /* Hover: a guaranteed-visible brighten + lift (button-hoverBackground alone is imperceptible in most
       themes because it's nearly identical to button-background). */
    .ctool-editor:hover { filter: brightness(1.12); box-shadow: 0 1px 7px rgba(0,0,0,0.22); }
    /* Active ("Showing in editor"): looks pressed/engaged — darker inset blue + focus ring — so the on/off
       toggle state is obvious at a glance, while keeping the blue identity. */
    .ctool-editor.ctool-on {
      filter: brightness(0.88);
      box-shadow: inset 0 1px 3px rgba(0,0,0,0.4), 0 0 0 1px var(--vscode-focusBorder);
    }
    .ctool-editor.ctool-on:hover { filter: brightness(0.96); }
    /* Explain: the premium AI launcher — a deep, rich purple (the old hue, darkened so it doesn't
       glare in dark mode; deep-purple + white text also stays high-contrast in light mode). Same
       vertical padding as its siblings so the toolbar row stays perfectly aligned. */
    .ctool-explain {
      color: #fff; font-weight: 600; padding: 4px 12px; border: 1px solid rgba(110,80,190,0.55);
      background-color: #6a4bc4;
      background-image: linear-gradient(100deg, #5a44c8, #8850c4);
      box-shadow: 0 1px 6px rgba(80,60,170,0.28);
      transition: filter 0.1s ease, box-shadow 0.1s ease, border-color 0.1s ease;
    }
    /* Hover: stay purple (re-assert the gradient so the base ctool grey hover can't win), just brighten +
       lift with a stronger purple glow and a lighter purple border — no hue flip. */
    .ctool-explain:hover {
      background-color: #6a4bc4;
      background-image: linear-gradient(100deg, #5a44c8, #8850c4);
      filter: brightness(1.12);
      border-color: #a875e0;
      box-shadow: 0 2px 13px rgba(120,80,220,0.5);
    }
    .ctool-explain[disabled] { filter: grayscale(0.4); }
    .ctool-explain[disabled]:hover { filter: grayscale(0.4); border-color: rgba(110,80,190,0.55); box-shadow: 0 1px 6px rgba(80,60,170,0.28); }
    .ctool-explain svg { filter: drop-shadow(0 0 2px rgba(150,130,220,0.5)); }

    /* explain card (v3): self-contained header + collapsible body + streaming progress */
    .explain {
      margin: 0 0 12px; border-radius: 9px; overflow: hidden;
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.22));
      background: var(--vscode-editorWidget-background, rgba(128,128,128,0.05));
      transition: border-color 0.1s ease;
    }
    .explain.streaming, .explain.done { border-left: 2px solid rgba(122,92,201,0.85); }
    .explain.error { border-left: 2px solid var(--vscode-errorForeground, #d33); }
    .explain.stale { border-left-color: rgba(128,128,128,0.5); }
    /* A finished explanation is double-click-to-collapse; a blue hover border hints it's interactive
       (mirrors the prompt box's hover). Only the top/right/bottom recolor, so the left accent
       (purple, or grey when stale) is preserved. */
    .explain.done:hover {
      border-top-color: var(--vscode-focusBorder);
      border-right-color: var(--vscode-focusBorder);
      border-bottom-color: var(--vscode-focusBorder);
    }
    /* Header is a single non-wrapping row: badge · title · [flexible gap] · action buttons. As the panel
       narrows the title (and streaming label) collapse first, then the buttons shrink — buttons never wrap
       below the text and never slide off the card edge. */
    .ex-head {
      display: flex; align-items: center; flex-wrap: nowrap; gap: 8px; padding: 6px 10px; font-size: 0.82em;
      border-bottom: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.16));
    }
    .explain.collapsed .ex-head { border-bottom: none; }
    .ex-badge {
      display: inline-flex; align-items: center; gap: 3px; font-weight: 700; font-size: 0.9em; flex: 0 0 auto;
      padding: 1px 6px; border-radius: 5px; color: #fff; background: linear-gradient(100deg, #5a44c8, #8850c4);
    }
    .ex-badge svg { width: 11px; height: 11px; }
    .ex-title { font-weight: 600; opacity: 0.9; flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ex-gen { display: inline-flex; align-items: center; gap: 5px; opacity: 0.7; flex: 0 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; }
    .ex-gen .ex-dot { flex: 0 0 auto; }
    .ex-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(122,92,201,1); animation: exblink 1s ease-in-out infinite; }
    /* out-of-date: a neutral, hollow marker (no extra hue competing with the gold bookmark accent) */
    .ex-dirty {
      display: inline-flex; align-items: center; gap: 3px; font-size: 0.9em; padding: 1px 7px; border-radius: 4px; flex: 0 0 auto;
      color: var(--vscode-descriptionForeground, rgba(180,180,180,0.9));
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.5)); background: transparent;
    }
    .ex-dirty svg { opacity: 0.8; }
    /* Right-side controls: grouped, pushed right, never shrinking or wrapping. */
    .ex-actions { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; margin-left: auto; }
    .ex-mini {
      display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: 0.95em; flex: 0 0 auto;
      padding: 2px 7px; border-radius: 5px; cursor: pointer; color: var(--vscode-foreground);
      background: transparent; border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.28));
    }
    .ex-mini:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.16)); }
    .ex-mini svg { flex: 0 0 auto; }
    .ex-mini-lbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* Narrow: drop only the secondary "Generating…" word — keep the main "Explanation"/"Explaining" title. */
    body.narrow .ex-gen-lbl { display: none; }
    /* Tight: now drop the title too, plus the Stop / out-of-date labels, and shrink buttons to icon-size. */
    body.tight .ex-title, body.tight .ex-mini-lbl, body.tight .ex-dirty-lbl { display: none; }
    body.tight .ex-mini { padding: 3px 5px; gap: 0; }
    body.tight .ex-dirty { gap: 0; }
    .ex-stop { color: var(--vscode-errorForeground, #d33); }
    .ex-body { padding: 9px 11px; }
    .explain.streaming .ex-body { min-height: 3.2em; }
    .explain-md { line-height: 1.5; overflow-wrap: anywhere; }
    .explain-md > :first-child { margin-top: 0; }
    .explain-md > :last-child { margin-bottom: 0; }
    .explain-md h3 { font-size: 1em; margin: 10px 0 4px; opacity: 0.92; }
    .explain-md p { margin: 0.4em 0; }
    .explain-md ul, .explain-md ol { margin: 0.4em 0; padding-left: 1.4em; }
    .ex-preview { padding: 8px 11px; opacity: 0.6; font-size: 0.9em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ex-stream { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.5; }
    /* While streaming, a brightness band sweeps left→right across the text at the SAME linear speed as the
       progress bar below it. The bar (translateX) and this text sweep use different mechanics, so at equal
       duration the text band covered 2× the distance per cycle (i.e. looked twice as fast). Playing this
       sweep over 2.30s (2× the bar's 1.15s) halves its linear speed so the two now travel in step.
       Theme-safe: dim = disabledForeground, bright = foreground. */
    .ex-stream.ex-live {
      color: transparent;
      -webkit-background-clip: text; background-clip: text;
      background-image: linear-gradient(100deg,
        var(--vscode-disabledForeground, rgba(140,140,140,0.55)) 0%,
        var(--vscode-disabledForeground, rgba(140,140,140,0.55)) 40%,
        var(--vscode-foreground) 50%,
        var(--vscode-disabledForeground, rgba(140,140,140,0.55)) 60%,
        var(--vscode-disabledForeground, rgba(140,140,140,0.55)) 100%);
      background-size: 256% 100%;
      animation: extextsweep 1.7s linear infinite;
    }
    .ex-stream.ex-live::after { content: "\u258B"; margin-left: 1px; color: rgba(122,92,201,1); animation: exblink 1s step-end infinite; }
    @keyframes extextsweep { 0% { background-position: 100% 0; } 100% { background-position: 0% 0; } }
    .ex-dim { opacity: 0.6; margin-bottom: 6px; }
    .ex-note { margin-top: 6px; font-size: 0.82em; opacity: 0.7; }
    .ex-emsg { display: block; color: var(--vscode-errorForeground, #d33); font-size: 0.92em; margin-bottom: 6px; }
    .ex-retry { margin-top: 2px; }
    /* streaming progress bar — an indeterminate sweep that stays put while text grows */
    .ex-progress { height: 2px; background: rgba(122,92,201,0.16); overflow: hidden; }
    .ex-progress span {
      display: block; height: 100%; width: 34%;
      background: linear-gradient(90deg, transparent, rgba(122,92,201,0.95), transparent);
      animation: exslide 1.15s linear infinite;
    }
    @keyframes exslide { 0% { transform: translateX(-120%); } 100% { transform: translateX(340%); } }
    @keyframes exblink { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
    /* pre-text shimmer (before the first token arrives): the SAME left→right sweep at the SAME speed as
       the streaming text (2.30s), so the whole "generating" state animates in one consistent rhythm. */
    .ex-shimmer { display: flex; flex-direction: column; gap: 6px; }
    .ex-shimmer span {
      height: 9px; border-radius: 4px;
      background-color: rgba(128,128,128,0.14);
      background-image: linear-gradient(100deg,
        transparent 0%, transparent 40%,
        rgba(128,128,128,0.30) 50%,
        transparent 60%, transparent 100%);
      background-size: 256% 100%;
      animation: extextsweep 1.7s linear infinite;
    }
    .ex-shimmer span:nth-child(1) { width: 92%; }
    .ex-shimmer span:nth-child(2) { width: 74%; }
    .ex-shimmer span:nth-child(3) { width: 84%; }

    /* changed-files panel (v2): a bordered dropdown of file rows */
    .cc-body {
      margin: 0 0 12px; padding: 6px; border-radius: 8px; display: flex; flex-direction: column; gap: 2px;
      background: var(--vscode-editorWidget-background, rgba(128,128,128,0.05));
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2));
    }
    .cc-bar { display: flex; align-items: stretch; flex-wrap: wrap; gap: 8px; }
    .cc-btn {
      display: inline-flex; align-items: center; gap: 5px; font: inherit; font-size: 0.84em;
      padding: 4px 10px; border-radius: 5px; cursor: pointer;
      flex: 1 1 auto; min-width: 0; justify-content: center;
      color: var(--vscode-button-secondaryForeground, var(--vscode-foreground));
      background: var(--vscode-button-secondaryBackground, transparent);
      border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.3));
    }
    .cc-btn:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.18)); }
    .cc-primary {
      color: var(--vscode-button-foreground); background: var(--vscode-button-background);
      border-color: var(--vscode-button-background);
    }
    .cc-primary:hover { background: var(--vscode-button-hoverBackground, var(--vscode-button-background)); }
    .cc-primary.cc-on {
      background: var(--vscode-inputOption-activeBackground, var(--vscode-button-background));
      border-color: var(--vscode-focusBorder, var(--vscode-button-background));
    }
    .cc-btn-ico { display: inline-flex; line-height: 1; flex: 0 0 auto; }
    .cc-lbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .cc-x { flex: 0 0 auto; opacity: 0.8; }
    .cc-count {
      opacity: 0.85; font-variant-numeric: tabular-nums; flex: 0 0 auto;
      background: var(--vscode-badge-background, rgba(128,128,128,0.2));
      color: var(--vscode-badge-foreground, inherit);
      border-radius: 8px; padding: 0 6px; margin: 0 2px;
    }
    .cc-caret { font-size: 0.8em; opacity: 0.7; }

    /* changed-files dropdown: a list of expandable file rows (pill + inline diff card) */
    .cc-pills { margin-top: 10px; display: flex; flex-direction: column; gap: 4px; }
    .cc-status { font-size: 0.82em; opacity: 0.7; padding: 4px 2px; font-style: italic; }
    .cc-fileitem {
      border: 1px solid transparent; border-radius: 6px; min-width: 0;
    }
    .cc-fileitem:has(.cc-card-body) { border-color: var(--vscode-widget-border, rgba(128,128,128,0.22)); background: var(--vscode-editor-background); }
    .cc-pillrow {
      display: flex; align-items: center; gap: 7px; min-width: 0;
      padding: 3px 5px; border-radius: 5px;
    }
    .cc-pillrow.cc-clickable { cursor: pointer; }
    .cc-pillrow:hover { background: var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.1)); }
    .cc-pillrow-actions { margin-left: auto; display: inline-flex; gap: 8px; flex: 0 0 auto; }
    .cc-caret {
      flex: 0 0 auto; width: 1em; text-align: center; font-size: 0.8em; opacity: 0.7;
      user-select: none; pointer-events: none;
    }
    .cc-caret-blank { visibility: hidden; }
    .cc-act { font-size: 0.78em; cursor: pointer; color: var(--vscode-textLink-foreground); white-space: nowrap; }
    .cc-act:hover { text-decoration: underline; }
    .cc-unavail { font-size: 0.76em; opacity: 0.6; font-style: italic; }
    .cc-old { font-size: 0.78em; opacity: 0.6; }
    .cc-stats { font-size: 0.8em; display: inline-flex; gap: 6px; flex: 0 0 auto; }
    .cc-add { color: var(--vscode-charts-green, #587c0c); font-variant-numeric: tabular-nums; }
    .cc-del { color: var(--vscode-charts-red, #a31515); font-variant-numeric: tabular-nums; }
    .cc-drift {
      font-size: 0.74em; padding: 1px 6px; border-radius: 8px; flex: 0 0 auto;
      color: var(--vscode-charts-yellow, #b58900);
      border: 1px solid var(--vscode-charts-yellow, #b58900);
      opacity: 0.85;
    }
    .cc-badge {
      font-size: 0.7em; text-transform: uppercase; letter-spacing: 0.03em;
      padding: 1px 6px; border-radius: 4px; flex: 0 0 auto; font-weight: 600;
      border: 1px solid transparent;
    }
    .cc-badge-new { color: var(--vscode-charts-green, #587c0c); border-color: var(--vscode-charts-green, #587c0c); }
    .cc-badge-del { color: var(--vscode-charts-red, #a31515); border-color: var(--vscode-charts-red, #a31515); }
    .cc-badge-ren { color: var(--vscode-charts-blue, #1a85ff); border-color: var(--vscode-charts-blue, #1a85ff); }

    /* expandable compact diff inside a file row */
    .cc-card-body {
      border-top: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.2)); overflow-x: auto;
    }
    .cc-diff {
      font-family: var(--vscode-editor-font-family, ui-monospace, monospace);
      font-size: calc(var(--vscode-editor-font-size, 12px) * 0.9); padding: 4px 0;
    }
    .cc-diff .dl { display: block; white-space: pre; padding: 0 8px; }
    .cc-diff .dl-sign { display: inline-block; width: 1.1em; opacity: 0.7; user-select: none; }
    .cc-diff .dl-add { background: var(--vscode-diffEditor-insertedLineBackground, rgba(80,160,80,0.16)); }
    .cc-diff .dl-del { background: var(--vscode-diffEditor-removedLineBackground, rgba(200,80,80,0.16)); }
    .cc-diff .dl-ctx { opacity: 0.8; }
    .cc-diff .dl-gap { text-align: center; opacity: 0.4; padding: 0; }
  `;
}
