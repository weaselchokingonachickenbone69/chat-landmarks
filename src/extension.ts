import * as vscode from "vscode";
import * as fs from "node:fs/promises";
import * as fsSync from "node:fs";
import * as path from "node:path";
import { parseTranscript } from "./transcript/parseTranscript";
import { parseSessionMeta, type SessionMeta } from "./transcript/parseSessionMeta";
import type { Session } from "./transcript/types";
import { chooseSession, type SessionCandidate } from "./session/pickCurrentSession";
import type { SessionFile } from "./session/pickCurrentSession";
import { listSessionFiles, listAllSessionFiles, defaultWorkspaceStorageRoots } from "./host/locateSessions";
import { renderShellHtml } from "./webview/renderSession";
import { buildViewModel, type BookmarkView, type ViewModel } from "./webview/viewModel";
import { buildTocModel } from "./webview/tocViewModel";
import { BookmarkStore, type Bookmark } from "./bookmarks/BookmarkStore";
import { loadBookmarks, saveBookmarks } from "./host/bookmarkFile";
import { loadUiPrefs, saveUiPrefs, DEFAULT_UI_PREFS, type UiPrefs } from "./host/uiPrefsFile";
import { loadSettings, saveSettings, DEFAULT_SETTINGS, coerceSettings, type Settings } from "./host/settingsFile";
import { buildExplainInstructions } from "./explain/buildExplainInstructions";
import { matchingIds } from "./filter/filterTurns";
import { parseEditingSession } from "./codechanges/parseEditingSession";
import { buildUnifiedDiff } from "./codechanges/buildUnifiedDiff";
import { aggregateRangeChanges } from "./codechanges/aggregateRangeChanges";
import { diffToEditorHunks } from "./codechanges/diffToEditorHunks";
import { detectDrift } from "./codechanges/detectDrift";
import type { CodeTimeline, FileChange } from "./codechanges/types";
import { renderMarkdown } from "./webview/markdown";
import { resolveRange } from "./webview/turnGroups";
import { ExplainStore, type Explanation } from "./explain/ExplainStore";
import { loadExplanations, saveExplanations } from "./host/explanationsFile";
import { runExplain } from "./explain/runExplain";
import { fingerprintTurn } from "./explain/fingerprintTurn";
import { fingerprintRange } from "./explain/fingerprintRange";
import { buildExplainContext, buildRangeExplainContext } from "./explain/buildExplainContext";
import type { ExplainTurnInput, ExplainFileChange, ExplainCommand } from "./explain/types";

let panel: vscode.WebviewPanel | undefined;
let currentModel: ViewModel | undefined;
let currentSession: Session | undefined;
let currentSessionPath: string | undefined;
let codeTimeline: CodeTimeline | undefined;
let watcher: fsSync.FSWatcher | undefined;
let watchedDir: string | undefined;
let extContext: vscode.ExtensionContext | undefined;
/** Shared, throttled refresh trigger used by both the fs watcher and the visible-pane poll safety net. */
let refreshThrottled: (() => void) | undefined;
let pollTimer: ReturnType<typeof setInterval> | undefined;
/** Largest session-file mtime seen at the last refresh; the poll only fires when disk advances past it. */
let lastMaxMtime = 0;

let store: BookmarkStore;
let bookmarksPath: string;
let loadPromise: Promise<void>;

let explainStore: ExplainStore;
let explanationsPath: string;
/** State for an in-flight Explain stream, so Stop can cancel it and instantly finalize the partial. */
interface ExplainRun {
  cts: vscode.CancellationTokenSource;
  latestText: string;
  fingerprint: string;
  modelId?: string;
  finalized: boolean;
  /** Persists the (possibly partial) explanation for this run's scope (single turn or group range). */
  save: (content: string, meta: { modelId?: string; partial?: boolean; fingerprint?: string }) => void;
}
const explainInFlight = new Map<string, ExplainRun>();
let filter = { query: "", bookmarkedOnly: false };
let currentNotice: { kind: string } | null = null;

let uiPrefs: UiPrefs = { ...DEFAULT_UI_PREFS };
let uiPrefsPath: string;
let persistUiPrefs: (p: UiPrefs) => void = () => {};

let settings: Settings = { ...DEFAULT_SETTINGS };
let settingsPath: string;
let persistSettings: (s: Settings) => void = () => {};

let output: vscode.OutputChannel | undefined;
let lastDiagnostics: string[] = [];

/** Read-only virtual documents backing the "Open full diff" native editor. */
const DIFF_SCHEME = "chatlandmarks-diff";
const diffDocs = new Map<string, string>();
let diffSeq = 0;

/** File larger than this (chars) is summarized rather than diffed. */
const OVERSIZE_LIMIT = 400_000;

/**
 * mtime-keyed caches so we never re-read/re-parse an unchanged transcript. `metaCache` holds cheap
 * per-session metadata (used to pick / list sessions); `sessionCache` holds fully-parsed sessions for
 * the ones actually shown. Both are invalidated automatically when a file's modified time changes
 * (the file watcher refreshes on append), so they can't go stale.
 */
interface SessionMetaResult {
  meta: SessionMeta;
  notice: { kind: string } | null;
}
const metaCache = new Map<string, { token: string; result: SessionMetaResult }>();
const sessionCache = new Map<string, { token: string; session: Session }>();
const SESSION_CACHE_MAX = 8;

/** A cache token that changes whenever a session file is modified (mtime) or grows/shrinks (size). */
function cacheToken(file: SessionFile): string {
  return `${file.modifiedMs}:${file.size ?? -1}`;
}

/** In-editor reflection state: which turn is currently painted onto which files. */
interface Reflection {
  scopeId: string;
  label: string;
  changes: FileChange[];
  uris: Set<string>;
}
let reflection: Reflection | undefined;
let addedDeco: vscode.TextEditorDecorationType | undefined;
let deletedDeco: vscode.TextEditorDecorationType | undefined;
let reflectStatus: vscode.StatusBarItem | undefined;

function log(line: string): void {
  output?.appendLine(line);
}

const KNOWN_MAX_VERSION = 3;
const EMPTY_SESSION: Session = { version: 0, sessionId: "", title: "", turns: [] };

export function activate(context: vscode.ExtensionContext): void {
  extContext = context;
  output = vscode.window.createOutputChannel("Chat LandMarks");
  context.subscriptions.push(output);
  log(`[activate] v0.2.0 buildTag=V5-8 platform=${process.platform}`);

  bookmarksPath = path.join(context.globalStorageUri.fsPath, "bookmarks.json");
  const persist = debounce((all: Bookmark[]) => void saveBookmarks(bookmarksPath, all), 300);
  store = new BookmarkStore(persist);
  loadPromise = loadBookmarks(bookmarksPath).then((initial) => store.hydrate(initial));

  explanationsPath = path.join(context.globalStorageUri.fsPath, "explanations.json");
  const persistExplains = debounce((all: Explanation[]) => void saveExplanations(explanationsPath, all), 300);
  explainStore = new ExplainStore(persistExplains);
  loadPromise = Promise.all([
    loadPromise,
    loadExplanations(explanationsPath).then((initial) => explainStore.hydrate(initial)),
  ]).then(() => {});

  uiPrefsPath = path.join(context.globalStorageUri.fsPath, "ui-prefs.json");
  persistUiPrefs = debounce((p: UiPrefs) => void saveUiPrefs(uiPrefsPath, p), 300);
  loadPromise = Promise.all([loadPromise, loadUiPrefs(uiPrefsPath).then((p) => { uiPrefs = p; })]).then(() => {});

  settingsPath = path.join(context.globalStorageUri.fsPath, "settings.json");
  persistSettings = debounce((s: Settings) => void saveSettings(settingsPath, s), 300);
  loadPromise = Promise.all([loadPromise, loadSettings(settingsPath).then((s) => { settings = s; })]).then(() => {});

  const diffProvider: vscode.TextDocumentContentProvider = {
    provideTextDocumentContent: (uri) => diffDocs.get(uri.toString()) ?? "",
  };
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(DIFF_SCHEME, diffProvider),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("chatLandmarks.openCompanion", () => openCompanion(context)),
    vscode.commands.registerCommand("chatLandmarks.showDiagnostics", () => {
      output?.show(true);
    }),
    vscode.commands.registerCommand("chatLandmarks.clearReflection", () => clearReflection()),
  );

  // Reflection: created lazily; registered here for disposal + auto-clear listeners.
  reflectStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  reflectStatus.command = "chatLandmarks.clearReflection";
  context.subscriptions.push(reflectStatus);
  context.subscriptions.push(
    // Editing a reflected file invalidates the line mapping — clear to avoid stale highlights.
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (reflection && reflection.uris.has(e.document.uri.toString()) && e.contentChanges.length > 0) {
        clearReflection();
      }
    }),
    // Re-apply reflection when a reflected file becomes visible again (e.g. tab switch/split).
    vscode.window.onDidChangeVisibleTextEditors(() => {
      if (reflection) void reapplyReflection();
    }),
  );

  // Shared throttled refresh + a poll safety net: while the companion is VISIBLE, check ~every 0.9s
  // whether any session file's mtime advanced and, if so, refresh. This bounds worst-case detection
  // (e.g. if the directory watch didn't cover the file that changed) to ~1s without any idle re-render:
  // when nothing changed on disk, the poll triggers nothing, so the webview never flickers.
  refreshThrottled = leadingThrottle(() => { if (extContext) void refresh(extContext); }, 200);
  pollTimer = setInterval(() => void pollForChanges(), 900);
  context.subscriptions.push({ dispose: () => { if (pollTimer) clearInterval(pollTimer); pollTimer = undefined; } });

  // Reclaim the stray empty editor group VS Code creates when the user hits the native "Split Editor" on
  // our singleton webview (it can't render twice, so the new group stays a grey ghost).
  context.subscriptions.push(
    vscode.window.tabGroups.onDidChangeTabGroups(() => reclaimStraySplitGroups()),
    vscode.window.tabGroups.onDidChangeTabs(() => reclaimStraySplitGroups()),
  );

  const homeProvider: vscode.TreeDataProvider<never> = {
    getChildren: () => [],
    getTreeItem: (element) => element,
  };
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider("chatLandmarks.home", homeProvider),
  );

  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  status.text = "$(bookmark) Chat LandMarks";
  status.tooltip = "Open the Chat LandMarks companion";
  status.command = "chatLandmarks.openCompanion";
  status.show();
  context.subscriptions.push(status);

  // Revive the companion panel VS Code persists across window reloads, instead of leaving a dead blank
  // webview. We re-wire and re-render it, then repopulate from disk.
  context.subscriptions.push(
    vscode.window.registerWebviewPanelSerializer("chatLandmarks.companion", {
      deserializeWebviewPanel: async (revived) => {
        if (panel) {
          // A live panel already exists — drop the stale restored one to avoid a duplicate/blank pane.
          revived.dispose();
          return;
        }
        panel = revived;
        panel.webview.options = webviewOptions(context);
        wireUpPanel(panel, context);
        await refresh(context);
      },
    }),
  );
}

export function deactivate(): void {
  clearReflection(true);
  cancelAllExplains();
  addedDeco?.dispose();
  deletedDeco?.dispose();
  panel?.dispose();
  panel = undefined;
}

async function openCompanion(context: vscode.ExtensionContext): Promise<void> {
  if (!panel) {
    panel = vscode.window.createWebviewPanel(
      "chatLandmarks.companion",
      "Chat LandMarks",
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false },
      webviewOptions(context),
    );
    wireUpPanel(panel, context);
  } else {
    panel.reveal(vscode.ViewColumn.Beside);
  }

  await refresh(context);
}

let reclaiming = false;
let reclaimTimer: ReturnType<typeof setTimeout> | undefined;
/**
 * A webview is a singleton — it renders in exactly ONE editor group. VS Code's native "Split Editor" on
 * our companion therefore leaves a stray EMPTY editor group it can't paint (the grey ghost). While the
 * companion is open, close that empty group. We only ever close groups with ZERO tabs (never a group
 * holding the user's editors or our own live tab), and we debounce so the panel's column has settled
 * after the split before we scan — avoiding any transient-state misfire.
 */
function reclaimStraySplitGroups(): void {
  if (reclaimTimer) return; // a scan is already scheduled; coalesce the burst of split events
  reclaimTimer = setTimeout(() => {
    reclaimTimer = undefined;
    doReclaimStraySplitGroups();
  }, 60);
}

function doReclaimStraySplitGroups(): void {
  if (!panel || reclaiming) return;
  const homeCol = panel.viewColumn;
  if (homeCol === undefined) return; // don't scan while the column is unsettled
  const groups = vscode.window.tabGroups.all;
  if (groups.length < 2) return; // nothing was split

  const emptyGroups = groups.filter((g) => g.viewColumn !== homeCol && g.tabs.length === 0);
  if (emptyGroups.length === 0) return;

  reclaiming = true;
  void Promise.resolve(vscode.window.tabGroups.close(emptyGroups, true))
    .then(() => undefined, () => undefined)
    .then(() => { reclaiming = false; });
}

/** Webview options shared by fresh panels and panels VS Code revives after a window reload. */
function webviewOptions(context: vscode.ExtensionContext): vscode.WebviewPanelOptions & vscode.WebviewOptions {
  const distUri = vscode.Uri.joinPath(context.extensionUri, "dist");
  const mediaUri = vscode.Uri.joinPath(context.extensionUri, "media");
  return {
    enableScripts: true,
    retainContextWhenHidden: true,
    localResourceRoots: [distUri, mediaUri],
  };
}

/** Attaches the dispose/message handlers and renders the shell HTML into a (fresh or revived) panel. */
function wireUpPanel(target: vscode.WebviewPanel, context: vscode.ExtensionContext): void {
  const distUri = vscode.Uri.joinPath(context.extensionUri, "dist");
  const mediaUri = vscode.Uri.joinPath(context.extensionUri, "media");
  target.onDidDispose(() => {
    panel = undefined;
    currentModel = undefined;
    cancelAllExplains();
    stopWatching();
  });
  // If a group move / editor split re-inits the webview, repopulate it when it becomes visible again so
  // it never lingers as a blank pane.
  target.onDidChangeViewState(() => {
    if (target.visible) {
      postUiPrefs();
      postSettings();
      post();
    }
    // A native "Split Editor" on our singleton webview leaves a stray empty group (the grey ghost);
    // reclaim it. Runs here too (not just on tab-group events) to catch the split promptly.
    reclaimStraySplitGroups();
  });
  target.webview.onDidReceiveMessage((msg) => void handleMessage(msg));
  const nonce = makeNonce();
  const enrichScriptUri = target.webview
    .asWebviewUri(vscode.Uri.joinPath(distUri, "webview-enrich.js"))
    .toString();
  const katexCssUri = target.webview
    .asWebviewUri(vscode.Uri.joinPath(mediaUri, "katex", "katex.min.css"))
    .toString();
  target.webview.html = renderShellHtml({
    cspSource: target.webview.cspSource,
    nonce,
    enrichScriptUri,
    katexCssUri,
  });
}

async function refresh(context: vscode.ExtensionContext): Promise<void> {
  try {
    await loadPromise;
    const candidates = await gatherSessionFiles(context);
    lastMaxMtime = candidates.reduce((m, f) => Math.max(m, f.modifiedMs), 0);
    const selection = await selectSession(candidates);

    currentSession = selection.outcome.session;
    currentSessionPath = selection.path ?? undefined;
    currentNotice = selection.outcome.notice;
    codeTimeline = await loadCodeTimeline(selection.path);
    rebuildModel();
    watchSession(selection.path);
  } catch (err) {
    // Never leave the webview stuck on the loading state: surface an empty/unreadable view instead.
    log(`[refresh] failed: ${(err as Error)?.message ?? err}`);
    currentSession = currentSession ?? EMPTY_SESSION;
    currentNotice = { kind: "unreadable" };
    rebuildModel();
  }
}

/**
 * Poll safety net (runs only while the companion is visible): cheaply probe every session file's mtime and
 * trigger a throttled refresh iff the newest one advanced past what we last rendered. No parsing and no
 * webview post happen when nothing changed, so the visible pane never re-renders/flickers on idle polls.
 */
async function pollForChanges(): Promise<void> {
  if (!panel || !panel.visible || !extContext) return;
  try {
    const candidates = await gatherSessionFiles(extContext, true);
    const mx = candidates.reduce((m, f) => Math.max(m, f.modifiedMs), 0);
    if (mx > lastMaxMtime) {
      lastMaxMtime = mx;
      refreshThrottled?.();
    }
  } catch {
    /* transient fs error — the next poll retries */
  }
}

/**
 * Chooses the session to show using the pin-aware `chooseSession` policy (unit-tested): a valid pin wins,
 * otherwise auto-follow the most-recent session with turns. Only cheap METADATA is read for every
 * candidate (in parallel, cached by mtime); the chosen session is then fully parsed. This keeps startup
 * and session-switching fast even with many large chats.
 */
async function selectSession(
  candidates: SessionFile[],
): Promise<{ path: string | null; outcome: { session: Session; notice: { kind: string } | null } }> {
  const metas = await Promise.all(
    candidates.map(async (file) => ({ file, result: await loadMeta(file) })),
  );

  const selectorInput: SessionCandidate[] = metas.map(({ file, result }) => ({
    sessionId: sessionIdOf(file.path),
    modifiedMs: file.modifiedMs,
    hasTurns: result.meta.turnCount > 0,
  }));

  const choice = chooseSession(selectorInput, { pinnedSessionId: uiPrefs.selectedSessionId ?? null });
  log(`[selectSession] mode=${choice.mode} session=${choice.sessionId ?? "(none)"} (${candidates.length} candidate(s))`);
  if (!choice.sessionId) return { path: null, outcome: { session: EMPTY_SESSION, notice: null } };

  const chosen = metas.find(({ file }) => sessionIdOf(file.path) === choice.sessionId);
  if (!chosen) return { path: null, outcome: { session: EMPTY_SESSION, notice: null } };

  // Full-parse only the session we're actually going to show (cached by mtime).
  const outcome = await loadOutcomeCached(chosen.file);
  return { path: chosen.file.path, outcome };
}

/** The session id is the transcript file's basename without the `.jsonl` extension. */
function sessionIdOf(jsonlPath: string): string {
  return path.basename(jsonlPath, ".jsonl");
}

/** Resolves the editing-session `state.json` for a transcript path: <hash>/chatEditingSessions/<sid>/state.json. */
function editingStatePath(jsonlPath: string): string {
  const hashDir = path.dirname(path.dirname(jsonlPath)); // <hash>
  return path.join(hashDir, "chatEditingSessions", sessionIdOf(jsonlPath), "state.json");
}

/** Parses the current session's editing-session file into a code timeline (undefined when absent). */
async function loadCodeTimeline(jsonlPath: string | null): Promise<CodeTimeline | undefined> {
  if (!jsonlPath) return undefined;
  try {
    const raw = await fs.readFile(editingStatePath(jsonlPath), "utf8");
    return parseEditingSession(raw);
  } catch {
    return undefined; // no editing-session on disk (pruned/never created) -> degrade path handles it
  }
}

/** Watches the directory of the active session so appends (and new turns) refresh the view. */
function watchSession(currentPath: string | null): void {
  if (!currentPath) return;
  const dir = path.dirname(currentPath);
  if (dir === watchedDir) return;

  stopWatching();
  try {
    // The watcher shares the module-level throttled refresh (also used by the poll safety net); leading
    // edge so a just-entered prompt refreshes instantly, trailing edge coalesces the streaming burst.
    watcher = fsSync.watch(dir, { persistent: false }, () => refreshThrottled?.());
    watchedDir = dir;
  } catch {
    watcher = undefined;
    watchedDir = undefined;
  }
}

function stopWatching(): void {
  watcher?.close();
  watcher = undefined;
  watchedDir = undefined;
}

function rebuildModel(): void {
  if (!currentSession) return;
  const counts = codeFileCounts();
  const model = buildViewModel(
    currentSession,
    bookmarksForSession(currentSession.sessionId),
    counts,
  );
  const visible = matchingIds(
    model.turns.map((t) => ({ id: t.id, text: t.searchText, bookmarked: t.bookmarked })),
    filter,
  );
  for (const turn of model.turns) turn.hidden = !visible.has(turn.id);
  if (currentSession) {
    for (const turn of model.turns) {
      turn.hasExplanation = explainStore.has(currentSession.sessionId, turn.id);
    }
  }
  const changedCodeTurnIds = new Set<string>();
  for (const [id, count] of counts) if (count > 0) changedCodeTurnIds.add(id);
  model.toc = buildTocModel(currentSession, store.forSession(currentSession.sessionId), { changedCodeTurnIds });
  for (const entry of model.toc.saved) {
    entry.hasExplanation = explainStore.hasRange(currentSession.sessionId, entry.startId, entry.endId);
  }
  model.query = filter.query.trim();
  model.notice = currentNotice;
  model.diagnostics = model.turns.length === 0 ? lastDiagnostics : [];
  currentModel = model;
  post();
}

/** Cheap per-turn changed-file counts from the code timeline (drives the ✎ glyph and section count). */
function codeFileCounts(): Map<string, number> {
  const counts = new Map<string, number>();
  if (!codeTimeline) return counts;
  const owner = ownerOfRequest();
  // Union file uris per owning turn so a file touched by both a turn and its folded follow-ups counts once.
  const urisByOwner = new Map<string, Set<string>>();
  for (const requestId of codeTimeline.changedRequestIds) {
    const ownerId = owner.get(requestId) ?? requestId;
    let set = urisByOwner.get(ownerId);
    if (!set) { set = new Set<string>(); urisByOwner.set(ownerId, set); }
    for (const file of codeTimeline.summaryFor(requestId)) set.add(file.uri);
  }
  for (const [ownerId, set] of urisByOwner) counts.set(ownerId, set.size);
  return counts;
}

/** Maps every request id (turns + their folded system-initiated follow-ups) to its owning user turn id. */
function ownerOfRequest(): Map<string, string> {
  const map = new Map<string, string>();
  if (!currentSession) return map;
  for (const turn of currentSession.turns) {
    map.set(turn.id, turn.id);
    for (const followUpId of turn.followUpIds ?? []) map.set(followUpId, turn.id);
  }
  return map;
}

/** A turn's own request id plus any folded follow-up ids, in chronological order. */
function changeIdsForTurn(turnId: string): string[] {
  const turn = currentSession?.turns.find((t) => t.id === turnId);
  const followUps = turn?.followUpIds ?? [];
  return followUps.length > 0 ? [turnId, ...followUps] : [turnId];
}

/* ------------------------------------------------------------------ *
 * Scopes: a scope id is either a single turn id, or a group range
 * encoded as "g:<startId>..<endId>". The webview passes it through the
 * existing turnId-keyed messages so group headers reuse turn machinery.
 * ------------------------------------------------------------------ */

const GROUP_PREFIX = "g:";

function groupScopeId(startId: string, endId: string): string {
  return `${GROUP_PREFIX}${startId}..${endId}`;
}

function parseGroupScope(scopeId: string): { startId: string; endId: string } | null {
  if (!scopeId.startsWith(GROUP_PREFIX)) return null;
  const sep = scopeId.indexOf("..", GROUP_PREFIX.length);
  if (sep < 0) return null;
  return { startId: scopeId.slice(GROUP_PREFIX.length, sep), endId: scopeId.slice(sep + 2) };
}

/** Ordered member turn ids for a range, resolved over the current session. */
function memberIdsForRange(startId: string, endId: string): string[] {
  if (!currentSession) return [];
  const range = resolveRange(currentSession.turns.map((t) => t.id), startId, endId);
  return range ? range.members : [];
}

/** The NET code changes across a group's range (union of files, first-before → last-after). */
function changesForRange(startId: string, endId: string): FileChange[] {
  if (!codeTimeline) return [];
  const perMember = memberIdsForRange(startId, endId)
    .flatMap((id) => changeIdsForTurn(id))
    .map((id) => codeTimeline!.changesFor(id));
  return aggregateRangeChanges(perMember);
}

/** The changes for any scope id (single turn or group range). */
function changesForScope(scopeId: string): FileChange[] {
  const group = parseGroupScope(scopeId);
  if (group) return changesForRange(group.startId, group.endId);
  if (!codeTimeline) return [];
  const ids = changeIdsForTurn(scopeId);
  // No folded follow-ups → the exact single-turn path (unchanged behavior). Otherwise net the turn + follow-ups.
  if (ids.length === 1) return codeTimeline.changesFor(scopeId);
  return aggregateRangeChanges(ids.map((id) => codeTimeline!.changesFor(id)));
}

/** A short human label for a scope (used in the reflect status bar). */
function scopeLabel(scopeId: string): string {
  const group = parseGroupScope(scopeId);
  if (!group) return `Prompt #${turnIndex(scopeId) + 1}`;
  const ids = currentSession?.turns.map((t) => t.id) ?? [];
  const range = resolveRange(ids, group.startId, group.endId);
  return range ? `Turns ${range.startIndex + 1}\u2013${range.endIndex + 1}` : "Group";
}

function bookmarksForSession(sessionId: string): Map<string, BookmarkView> {
  const map = new Map<string, BookmarkView>();
  for (const b of store.forSession(sessionId)) {
    // Only genuine single-turn bookmarks flag a card as bookmarked. A group's start turn must NOT
    // look starred/golden just because a group begins there (the group lives in the Contents pane).
    if (b.startRequestId === b.endRequestId) {
      map.set(b.startRequestId, { description: b.description });
    }
  }
  return map;
}

/** Whether the "confirm before deleting" guard is on (VS Code setting; defaults to true). */
function confirmBeforeDeleteEnabled(): boolean {
  return settings.confirmBeforeDeletingBookmark;
}

/** Asks the user to confirm removing a bookmark/group. Returns true to proceed. Honors the setting. */
async function confirmDeleteBookmark(bookmark: Bookmark | undefined, isGroup: boolean): Promise<boolean> {
  if (!confirmBeforeDeleteEnabled()) return true;
  const noun = isGroup ? "group" : "bookmark";
  const named = bookmark?.description ? `"${bookmark.description}"` : `this ${noun}`;
  const choice = await vscode.window.showWarningMessage(
    `Delete ${named}?`,
    { modal: true, detail: "The turns themselves are not affected. You can turn this confirmation off in Chat LandMarks settings (the gear, bottom-left)." },
    "Delete",
  );
  return choice === "Delete";
}

function post(): void {
  if (panel && currentModel) {
    panel.webview.postMessage({ type: "render", model: currentModel });
  }
}

/** The pane's open state at startup, honoring the contents-pane-startup setting; "remember" keeps the
 *  persisted value. Only forced on a fresh client init (ready), never on a re-show. */
function startupRailOpen(): boolean {
  if (settings.contentsPaneStartup === "open") return true;
  if (settings.contentsPaneStartup === "closed") return false;
  return uiPrefs.railOpen;
}

function postUiPrefs(startup = false): void {
  let railOpen = uiPrefs.railOpen;
  if (startup) {
    railOpen = startupRailOpen();
    if (railOpen !== uiPrefs.railOpen) {
      uiPrefs = { ...uiPrefs, railOpen };
      persistUiPrefs(uiPrefs);
    }
  }
  panel?.webview.postMessage({ type: "uiPrefs", railOpen, railWidth: uiPrefs.railWidth });
}

function postSettings(): void {
  panel?.webview.postMessage({ type: "settings", settings });
}

async function handleMessage(msg: any): Promise<void> {
  const sessionId = currentSession?.sessionId;
  switch (msg?.type) {
    case "ready":
      postUiPrefs(true);
      postSettings();
      post();
      return;
    case "setUiPrefs": {
      uiPrefs = {
        ...uiPrefs,
        railOpen: Boolean(msg.railOpen),
        railWidth: typeof msg.railWidth === "number" ? msg.railWidth : uiPrefs.railWidth,
      };
      persistUiPrefs(uiPrefs);
      return;
    }
    case "setSettings": {
      settings = coerceSettings(msg.settings);
      persistSettings(settings);
      return;
    }
    case "restoreDefaultSettings": {
      const choice = await vscode.window.showWarningMessage(
        "Restore all Chat LandMarks settings to their defaults?",
        { modal: true, detail: "This resets behavior, AI Explain, and appearance settings. Your bookmarks and explanations are not affected." },
        "Restore defaults",
      );
      if (choice !== "Restore defaults") return;
      settings = { ...DEFAULT_SETTINGS, explainSections: { ...DEFAULT_SETTINGS.explainSections }, explainStyle: { ...DEFAULT_SETTINGS.explainStyle } };
      persistSettings(settings);
      postSettings();
      return;
    }
    case "setFilter": {
      filter = {
        query: typeof msg.query === "string" ? msg.query : "",
        bookmarkedOnly: Boolean(msg.bookmarkedOnly),
      };
      rebuildModel();
      return;
    }
    case "toggleBookmark": {
      if (!sessionId) return;
      if (store.isBookmarked(sessionId, msg.turnId)) {
        // Removing via the star deletes the bookmark. Confirm only when it carries a name (real data
        // to lose); an unnamed star stays a quick toggle.
        const existing = store.get(sessionId, msg.turnId);
        if (existing?.description && !(await confirmDeleteBookmark(existing, false))) return;
        store.remove(sessionId, msg.turnId);
      } else {
        const name = await vscode.window.showInputBox({
          prompt: "Name this bookmark (optional)",
          placeHolder: "Enter to save, Esc to skip",
        });
        store.add(sessionId, msg.turnId, name && name.length > 0 ? name : null);
      }
      rebuildModel();
      return;
    }
    case "renameBookmark": {
      if (!sessionId) return;
      const startId = msg.startId ?? msg.turnId;
      const endId = msg.endId ?? msg.turnId;
      const current = store.getRange(sessionId, startId, endId);
      const name = await vscode.window.showInputBox({
        prompt: "Rename bookmark",
        value: current?.description ?? "",
        placeHolder: "Enter to save, Esc to cancel",
      });
      if (name !== undefined) {
        store.renameRange(sessionId, startId, endId, name.length > 0 ? name : null);
        rebuildModel();
      }
      return;
    }
    case "deleteBookmark": {
      if (!sessionId) return;
      const startId = msg.startId ?? msg.turnId;
      const endId = msg.endId ?? msg.turnId;
      const bm = store.getRange(sessionId, startId, endId);
      if (!(await confirmDeleteBookmark(bm, startId !== endId))) return;
      store.removeRange(sessionId, startId, endId);
      rebuildModel();
      return;
    }
    case "createGroup": {
      if (!sessionId || !msg.startId || !msg.endId) return;
      const name = await vscode.window.showInputBox({
        prompt: "Name this group (optional)",
        placeHolder: "Enter to save, Esc to skip",
      });
      store.addRange(sessionId, msg.startId, msg.endId, name && name.length > 0 ? name : null);
      rebuildModel();
      const label = name && name.length > 0 ? `"${name}"` : "Group";
      vscode.window.setStatusBarMessage(`Chat LandMarks: ${label} saved — open Contents to view it.`, 4000);
      return;
    }
    case "requestCodeChanges": {
      if (!panel) return;
      const files = await buildFileEntries(msg.turnId);
      panel.webview.postMessage({ type: "codeChanges", turnId: msg.turnId, files });
      return;
    }
    case "requestFileDiff": {
      if (!panel) return;
      const change = findChange(msg.turnId, msg.uri);
      panel.webview.postMessage({ type: "fileDiff", turnId: msg.turnId, uri: msg.uri, diff: change ? compactDiff(change) : null });
      return;
    }
    case "reflectInEditor": {
      reflectTurn(msg.turnId);
      return;
    }
    case "clearReflection": {
      clearReflection();
      return;
    }
    case "openFileDiff": {
      const file = findChange(msg.turnId, msg.uri);
      if (file) await openDiffFor(file, msg.mode === "afterNow" ? "afterNow" : "beforeAfter", true);
      return;
    }
    case "openFile": {
      await openDiskFile(msg.uri);
      return;
    }
    case "copyText": {
      if (typeof msg.text === "string") await vscode.env.clipboard.writeText(msg.text);
      return;
    }
    case "pickSession": {
      await pickSession();
      return;
    }
    case "requestExplain": {
      await handleExplain(msg.turnId, Boolean(msg.regenerate));
      return;
    }
    case "stopExplain": {
      finalizeExplainStop(msg.turnId);
      return;
    }
  }
}

/* ------------------------------------------------------------------ *
 * In-editor reflection: paint a turn's changes onto already-open files
 * ------------------------------------------------------------------ */

function ensureDecorations(): void {
  if (addedDeco && deletedDeco) return;
  addedDeco = vscode.window.createTextEditorDecorationType({
    isWholeLine: true,
    backgroundColor: new vscode.ThemeColor("diffEditor.insertedLineBackground"),
    borderWidth: "0 0 0 3px",
    borderStyle: "solid",
    borderColor: new vscode.ThemeColor("diffEditorGutter.insertedLineBackground"),
    overviewRulerColor: new vscode.ThemeColor("diffEditorOverview.insertedForeground"),
    overviewRulerLane: vscode.OverviewRulerLane.Left,
  });
  // Deletions can't be true phantom lines (VS Code lays lines at fixed positions), so they render as a
  // per-instance end-of-line red attachment + a rich hover (see decorationsFor). The type stays minimal
  // so it never adds noise to modified (green) lines that share the anchor.
  deletedDeco = vscode.window.createTextEditorDecorationType({
    overviewRulerColor: new vscode.ThemeColor("diffEditorOverview.removedForeground"),
    overviewRulerLane: vscode.OverviewRulerLane.Left,
  });
}

/** Visible editors currently showing the given file uri. */
function visibleEditorsFor(uri: string): vscode.TextEditor[] {
  return vscode.window.visibleTextEditors.filter((ed) => ed.document.uri.toString() === uri);
}

/**
 * Reflects a turn's changes in the editor: paints decorations on every changed file that is currently open
 * (and still matches the turn's result). Never auto-opens a file — opening one later (e.g. from the file
 * dropdown) paints it automatically via the visible-editors listener.
 */
function reflectTurn(scopeId: string): void {
  if (!codeTimeline) return;
  const changes = changesForScope(scopeId).filter((c) => c.after !== "" && !classifyContent(c.before, c.after));
  if (changes.length === 0) {
    clearReflection(); // nothing to show here — don't leave a previous reflection misleadingly active
    vscode.window.showInformationMessage("Chat LandMarks: no reflectable code changes here.");
    return;
  }

  clearReflection(true);
  ensureDecorations();
  reflection = { scopeId, label: scopeLabel(scopeId), changes, uris: new Set(changes.map((c) => c.uri)) };

  const paintedNow = reapplyReflection();
  reflectStatus?.show();
  updateReflectStatus();
  postReflection(scopeId);

  // Never auto-open a file. If none of the changed files are open, paint nothing but keep the reflection
  // active — opening any of them (e.g. from the file dropdown) paints it automatically.
  if (paintedNow === 0) {
    const anyOpenButDrifted = changes.some((c) => visibleEditorsFor(c.uri).length > 0);
    vscode.window.setStatusBarMessage(
      anyOpenButDrifted
        ? "Chat LandMarks: those files changed since \u2014 open a diff to compare."
        : "Chat LandMarks: open a changed file (below) to see these edits highlighted.",
      5000,
    );
  }
}

/** Builds the added-line ranges and ghost removed-line decorations for a change, in the AFTER coordinates. */
function decorationsFor(
  editor: vscode.TextEditor,
  change: FileChange,
): { added: vscode.Range[]; deleted: vscode.DecorationOptions[] } | null {
  if (editor.document.getText() !== change.after) return null; // drifted — never paint misleading highlights
  const hunks = diffToEditorHunks(change.before, change.after);
  const lastLine = Math.max(0, editor.document.lineCount - 1);

  const added = hunks.changed.map((r) => new vscode.Range(r.startLine, 0, Math.min(r.endLine, lastLine), 0));

  // Removed lines: rendered as an end-of-line red attachment on the anchor line (never overlaps the real
  // text or the green lines) + a rich hover with the full removed code. True inline phantom lines aren't
  // possible via the decoration API, so "open diff ↗" remains the way to see full red/green side by side.
  const deleted: vscode.DecorationOptions[] = [];
  for (const d of hunks.deletions) {
    const line = Math.min(d.afterLine, lastLine);
    const hover = new vscode.MarkdownString();
    hover.appendMarkdown(`**${d.removed.length} line${d.removed.length === 1 ? "" : "s"} removed** by this prompt\n\n`);
    hover.appendCodeblock(d.removed.join("\n"), change.basename.split(".").pop() ?? "");

    // Show the actual removed code inline (red strikethrough) when it's a single short line; otherwise a count.
    const oneLine = d.removed.length === 1 ? d.removed[0]!.trim() : "";
    const inline = oneLine && oneLine.length <= 120
      ? `  \u2212 ${oneLine}`
      : `  \u2212 ${d.removed.length} line${d.removed.length === 1 ? "" : "s"} removed`;

    deleted.push({
      range: new vscode.Range(line, 0, line, 0),
      hoverMessage: hover,
      renderOptions: {
        after: {
          contentText: inline,
          color: new vscode.ThemeColor("gitDecoration.deletedResourceForeground"),
          fontStyle: "italic",
          textDecoration: "none; text-decoration: line-through; opacity: 0.8;",
        },
      },
    });
  }
  return { added, deleted };
}

/** Paints a change onto the given editors if their content still matches the turn's result. */
function paintChange(editors: vscode.TextEditor[], change: FileChange): boolean {
  let painted = false;
  for (const editor of editors) {
    const deco = decorationsFor(editor, change);
    if (!deco) continue;
    editor.setDecorations(addedDeco!, deco.added);
    editor.setDecorations(deletedDeco!, deco.deleted);
    painted = true;
  }
  return painted;
}

/** Re-applies the active reflection to matching visible editors; returns how many files were painted. */
function reapplyReflection(): number {
  if (!reflection) return 0;
  let painted = 0;
  for (const uri of reflection.uris) {
    const change = reflection.changes.find((c) => c.uri === uri);
    const editors = visibleEditorsFor(uri);
    if (change && editors.length && paintChange(editors, change)) painted++;
  }
  return painted;
}

function clearReflection(silent = false): void {
  if (addedDeco || deletedDeco) {
    for (const editor of vscode.window.visibleTextEditors) {
      if (addedDeco) editor.setDecorations(addedDeco, []);
      if (deletedDeco) editor.setDecorations(deletedDeco, []);
    }
  }
  reflection = undefined;
  reflectStatus?.hide();
  if (!silent) postReflection(null);
}

function updateReflectStatus(): void {
  if (!reflectStatus || !reflection) return;
  reflectStatus.text = `$(eye) ${reflection.label} changes`;
  reflectStatus.tooltip = "Chat LandMarks is showing these changes in the editor — click to clear";
  reflectStatus.show();
}

function postReflection(turnId: string | null): void {
  panel?.webview.postMessage({ type: "reflection", turnId });
}

function turnIndex(turnId: string): number {
  return currentSession?.turns.findIndex((t) => t.id === turnId) ?? -1;
}

/** Builds lightweight per-file entries (kind + counts + drift) for a scope's changed-file list. */
async function buildFileEntries(scopeId: string): Promise<unknown[]> {
  const changes = changesForScope(scopeId);
  if (changes.length > 0) {
    const entries = [];
    for (const change of changes) {
      const contentKind = classifyContent(change.before, change.after);
      const drift = await driftFor(change);
      if (contentKind) {
        entries.push({ uri: change.uri, path: change.path, basename: change.basename, kind: contentKind, drift, omitted: contentKind });
        continue;
      }
      const diff = buildUnifiedDiff(change.before, change.after, change.kind);
      entries.push({
        uri: change.uri,
        path: change.path,
        basename: change.basename,
        kind: change.kind,
        oldPath: change.oldPath,
        adds: diff.adds,
        dels: diff.dels,
        drift,
      });
    }
    return entries;
  }

  // Degrade (single turns only): editing-session pruned but the transcript recorded file edits.
  const turn = parseGroupScope(scopeId) ? undefined : currentSession?.turns.find((t) => t.id === scopeId);
  if (turn && turn.filesChanged.length > 0) {
    return turn.filesChanged.map((p) => ({
      uri: fileUri(p),
      path: p,
      basename: baseName(p),
      kind: "modified",
      unavailable: true,
    }));
  }
  return [];
}

/** Detects binary (NUL byte) or oversized content that should be summarized rather than diffed. */
function classifyContent(before: string, after: string): "binary" | "oversized" | null {
  const sample = (after || before).slice(0, 8000);
  if (sample.indexOf("\u0000") >= 0) return "binary";
  if (Math.max(before.length, after.length) > OVERSIZE_LIMIT) return "oversized";
  return null;
}

async function driftFor(change: FileChange): Promise<"same" | "changed" | "missing"> {
  const disk = await readDiskText(change.uri);
  return detectDrift(change.after, disk);
}

function findChange(scopeId: string, uri: string): FileChange | undefined {
  return changesForScope(scopeId).find((c) => c.uri === uri);
}

async function readDiskText(uri: string): Promise<string | null> {
  try {
    const fsPath = vscode.Uri.parse(uri).fsPath;
    return await fs.readFile(fsPath, "utf8");
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ *
 * Explain: stream an AI summary of a turn into its card (v3)
 * ------------------------------------------------------------------ */

const TOOL_LABELS: Record<string, string> = {
  read: "read", edit: "edited", run: "ran", search: "searched",
  web: "fetched", check: "checks", think: "thinking", tool: "tools",
};
const REF_OPEN = "\uE000";
const REF_CLOSE = "\uE001";

/** Cancels any in-flight Explain requests (on panel close / deactivate). */
function cancelAllExplains(): void {
  for (const run of explainInFlight.values()) {
    run.finalized = true;
    run.cts.cancel();
  }
  explainInFlight.clear();
}

/**
 * Stops an in-flight Explain immediately: cancels the token and finalizes the UI + persistence from
 * whatever text has streamed so far. The provider may keep the underlying stream open a moment longer,
 * but the user sees an instant stop (the run is marked finalized so its own completion path is skipped).
 */
function finalizeExplainStop(scopeId: string): void {
  const run = explainInFlight.get(scopeId);
  const sessionId = currentSession?.sessionId;
  if (!run || run.finalized || !sessionId) return;
  run.finalized = true;
  run.cts.cancel();
  // Vacate the slot now; its own completion path is skipped (finalized) and stale deltas are blocked.
  explainInFlight.delete(scopeId);

  if (run.latestText.length > 0) {
    run.save(run.latestText, { modelId: run.modelId, partial: true, fingerprint: run.fingerprint });
    postExplainDone(scopeId, run.latestText, true, run.modelId, false, false);
    rebuildModel();
  } else {
    // Nothing had streamed yet — return the card to its idle "Explain" state.
    panel?.webview.postMessage({ type: "explainReset", turnId: scopeId });
  }
}

/** How to explain a scope (single turn or group range): context, fingerprint, and persistence. */
interface ScopeExplainSpec {
  buildContext: import("./explain/runExplain").ExplainContextBuilder;
  fingerprint: string;
  getCached: () => Explanation | undefined;
  save: (content: string, meta: { modelId?: string; partial?: boolean; fingerprint?: string }) => void;
}

async function buildScopeExplainSpec(scopeId: string): Promise<ScopeExplainSpec | undefined> {
  const sessionId = currentSession?.sessionId;
  if (!sessionId) return undefined;
  const group = parseGroupScope(scopeId);

  if (group) {
    const memberIds = memberIdsForRange(group.startId, group.endId);
    if (memberIds.length === 0) return undefined;
    const pairs: { id: string; input: ExplainTurnInput }[] = [];
    for (const id of memberIds) {
      const input = await buildExplainInput(id);
      if (input) pairs.push({ id, input });
    }
    if (pairs.length === 0) return undefined;
    const members = pairs.map((p) => p.input);
    const netFiles = netExplainFiles(group.startId, group.endId);
    const fingerprint = fingerprintRange(pairs);
    const instructions = buildExplainInstructions(settings, "group");
    return {
      buildContext: (o) => buildRangeExplainContext(members, { ...o, netFiles, instructions }),
      fingerprint,
      getCached: () => explainStore.getRange(sessionId, group.startId, group.endId),
      save: (content, meta) => void explainStore.setRange(sessionId, group.startId, group.endId, content, meta),
    };
  }

  const input = await buildExplainInput(scopeId);
  if (!input) return undefined;
  const instructions = buildExplainInstructions(settings, "single");
  return {
    buildContext: (o) => buildExplainContext(input, { ...o, instructions }),
    fingerprint: fingerprintTurn(input),
    getCached: () => explainStore.get(sessionId, scopeId),
    save: (content, meta) => void explainStore.set(sessionId, scopeId, content, meta),
  };
}

/** True when a scope is not yet explainable (a still-generating last turn is a member). */
function scopeInProgress(scopeId: string): boolean {
  const turns = currentSession?.turns ?? [];
  const last = turns[turns.length - 1];
  if (!last || last.complete === true) return false; // finished → explainable
  const group = parseGroupScope(scopeId);
  if (group) return memberIdsForRange(group.startId, group.endId).includes(last.id);
  return last.id === scopeId;
}

async function handleExplain(scopeId: string, regenerate: boolean): Promise<void> {
  const sessionId = currentSession?.sessionId;
  if (!sessionId || !panel) return;
  // Never explain while a member turn is still being written.
  if (scopeInProgress(scopeId)) return;

  const spec = await buildScopeExplainSpec(scopeId);
  if (!spec) return;
  const { fingerprint } = spec;

  if (!regenerate) {
    const cached = spec.getCached();
    if (cached) {
      // Stale only when the recorded content changed since. A missing fingerprint (older record) is
      // treated as not-stale to avoid false alarms.
      const stale = cached.fingerprint !== undefined && cached.fingerprint !== fingerprint;
      postExplainDone(scopeId, cached.content, Boolean(cached.partial), cached.modelId, true, stale);
      return;
    }
  }

  // Supersede any run still attached to this scope (rapid regenerate, or regenerate after a stop whose
  // stream hasn't wound down yet). Cancel + detach it so it can't post deltas or clear our new slot.
  const previous = explainInFlight.get(scopeId);
  if (previous) {
    previous.finalized = true;
    previous.cts.cancel();
    explainInFlight.delete(scopeId);
  }

  const cts = new vscode.CancellationTokenSource();
  const run: ExplainRun = { cts, latestText: "", fingerprint, finalized: false, save: spec.save };
  explainInFlight.set(scopeId, run);
  panel.webview.postMessage({ type: "explainStart", turnId: scopeId });

  const isCurrent = (): boolean => explainInFlight.get(scopeId) === run && !run.finalized;

  try {
    const result = await runExplain(spec.buildContext, cts.token, (text) => {
      run.latestText = text;
      if (isCurrent()) panel?.webview.postMessage({ type: "explainDelta", turnId: scopeId, text });
    });
    run.modelId = result.modelId;
    // Superseded by a newer run, or already finalized by Stop — don't post over the newer state.
    if (!isCurrent()) return;
    if (result.error && result.text.length === 0 && !result.cancelled) {
      panel?.webview.postMessage({ type: "explainError", turnId: scopeId, state: result.error });
      return;
    }
    run.save(result.text, { modelId: result.modelId, partial: result.cancelled, fingerprint });
    // Freshly generated — matches the current content, so never stale.
    postExplainDone(scopeId, result.text, Boolean(result.cancelled), result.modelId, false, false);
    rebuildModel();
  } finally {
    cts.dispose();
    // Only vacate the slot if it's still ours (a superseding run may have taken it over).
    if (explainInFlight.get(scopeId) === run) explainInFlight.delete(scopeId);
  }
}

function postExplainDone(
  turnId: string,
  content: string,
  partial: boolean,
  modelId: string | undefined,
  cached: boolean,
  stale: boolean,
): void {
  panel?.webview.postMessage({
    type: "explainDone",
    turnId,
    html: renderMarkdown(content),
    text: content,
    partial,
    modelId,
    cached,
    stale,
  });
}

/** Assembles the compact, host-side input the pure context builder needs for a turn. */
async function buildExplainInput(turnId: string): Promise<ExplainTurnInput | undefined> {
  const turn = currentSession?.turns.find((t) => t.id === turnId);
  if (!turn) return undefined;

  const actionCounts: Record<string, number> = {};
  const prose: string[] = [];
  const commands: ExplainCommand[] = [];
  const bump = (k: string): void => { actionCounts[k] = (actionCounts[k] ?? 0) + 1; };

  for (const seg of turn.answer) {
    if (seg.kind === "markdown") prose.push(stripRefPlaceholders(seg.text, seg.refs));
    else if (seg.kind === "reasoning") prose.push(seg.text);
    else if (seg.kind === "fileaction") bump(seg.action === "read" ? "read" : "edited");
    else if (seg.kind === "tool") {
      if (seg.icon === "run" && seg.detail) commands.push({ command: seg.detail });
      else bump(TOOL_LABELS[seg.icon] ?? "actions");
    }
  }

  const files: ExplainFileChange[] = [];
  const changes = changesForScope(turnId);
  for (const change of changes) {
    const contentKind = classifyContent(change.before, change.after);
    if (contentKind) {
      files.push({ basename: change.basename, path: change.path, kind: contentKind, diffText: null });
      continue;
    }
    const diff = buildUnifiedDiff(change.before, change.after, change.kind);
    files.push({ basename: change.basename, path: change.path, kind: normalizeKind(change.kind), diffText: diffModelToText(diff) });
  }
  if (files.length === 0 && turn.filesChanged.length > 0) {
    for (const p of turn.filesChanged) files.push({ basename: baseName(p), path: p, kind: "modified", diffText: null });
  }

  return { prompt: turn.prompt, answerText: prose.join("\n\n").trim(), actionCounts, files, commands };
}

function normalizeKind(kind: string): ExplainFileChange["kind"] {
  return kind === "created" || kind === "deleted" || kind === "renamed" || kind === "binary" || kind === "oversized"
    ? kind
    : "modified";
}

/** The group's NET diffs shaped for the range explain context (mirrors buildExplainInput's file mapping). */
function netExplainFiles(startId: string, endId: string): ExplainFileChange[] {
  const files: ExplainFileChange[] = [];
  for (const change of changesForRange(startId, endId)) {
    const contentKind = classifyContent(change.before, change.after);
    if (contentKind) {
      files.push({ basename: change.basename, path: change.path, kind: contentKind, diffText: null });
      continue;
    }
    const diff = buildUnifiedDiff(change.before, change.after, change.kind);
    files.push({ basename: change.basename, path: change.path, kind: normalizeKind(change.kind), diffText: diffModelToText(diff) });
  }
  return files;
}

/** Serializes a unified-diff model's hunks to `+/-/ `-prefixed text for the LLM payload. */
function diffModelToText(diff: { hunks: { lines: { type: string; text: string }[] }[] }): string {
  const out: string[] = [];
  diff.hunks.forEach((h, idx) => {
    if (idx > 0) out.push("@@");
    for (const ln of h.lines) {
      out.push((ln.type === "add" ? "+" : ln.type === "del" ? "-" : " ") + ln.text);
    }
  });
  return out.join("\n");
}

function stripRefPlaceholders(text: string, refs: { label: string }[]): string {
  return text.replace(new RegExp(REF_OPEN + "(\\d+)" + REF_CLOSE, "g"), (_m, idStr: string) => {
    const ref = refs[Number(idStr)];
    return ref ? ref.label : "";
  });
}

/** A compact diff model for the expandable in-chat "changed files" cards (capped for calm rendering). */
function compactDiff(change: FileChange): unknown {
  const contentKind = classifyContent(change.before, change.after);
  if (contentKind) return { omitted: contentKind };
  const diff = buildUnifiedDiff(change.before, change.after, change.kind, { contextLines: 2, maxLines: 80 });
  return { adds: diff.adds, dels: diff.dels, truncated: diff.truncated, hunks: diff.hunks };
}

/**
 * Opens one file's native diff. `beforeAfter` = before-this-prompt ↔ after-this-prompt (both read-only
 * virtual docs). `afterNow` = after-this-prompt ↔ the current file on disk (skipped if unchanged/missing).
 */
async function openDiffFor(change: FileChange, mode: "beforeAfter" | "afterNow", preview: boolean): Promise<boolean> {
  try {
    if (mode === "afterNow") {
      const now = await readDiskText(change.uri);
      if (now === null || now === change.after) return false; // gone, or no drift to show
      const left = makeDiffUri(change.path, " (after this prompt)", change.after);
      const right = vscode.Uri.parse(change.uri);
      await vscode.commands.executeCommand("vscode.diff", left, right, `${change.basename} — after ↔ current`, { preview });
      return true;
    }
    const left = makeDiffUri(change.path, " (before this prompt)", change.before);
    const right = makeDiffUri(change.path, " (after this prompt)", change.after);
    await vscode.commands.executeCommand("vscode.diff", left, right, `${change.basename} — before ↔ after`, { preview });
    return true;
  } catch {
    return false;
  }
}

function makeDiffUri(displayPath: string, suffix: string, content: string): vscode.Uri {
  const key = String(diffSeq++);
  const uri = vscode.Uri.from({ scheme: DIFF_SCHEME, path: displayPath + suffix, query: key });
  diffDocs.set(uri.toString(), content);
  // Bound memory: keep only the most recent handful of virtual docs.
  if (diffDocs.size > 40) {
    const oldest = diffDocs.keys().next().value;
    if (oldest) diffDocs.delete(oldest);
  }
  return uri;
}

async function openDiskFile(uri: string): Promise<void> {
  try {
    const target = vscode.Uri.parse(uri);
    const doc = await vscode.workspace.openTextDocument(target);
    await vscode.window.showTextDocument(doc, { preview: true, viewColumn: vscode.ViewColumn.One });
  } catch {
    vscode.window.showWarningMessage("Chat LandMarks: couldn't open that file (it may have moved or been deleted).");
  }
}

/** The header session picker: a native QuickPick over this workspace's non-empty sessions, with pin/auto. */
async function pickSession(): Promise<void> {
  if (!extContext) return;
  const candidates = await gatherSessionFiles(extContext);
  // Cheap, parallel, cached metadata — after the initial load this is a warm-cache no-op, so the picker
  // opens instantly instead of re-parsing every session.
  const metas = await Promise.all(
    candidates.map(async (file) => ({ file, result: await loadMeta(file) })),
  );
  const sessions = metas
    .filter(({ result }) => result.meta.turnCount > 0) // hide empty placeholder sessions
    .map(({ file, result }) => ({
      id: sessionIdOf(file.path),
      title: result.meta.title || "Copilot chat",
      turns: result.meta.turnCount,
      modifiedMs: file.modifiedMs,
    }));
  sessions.sort((a, b) => b.modifiedMs - a.modifiedMs);

  const pinnedId = uiPrefs.selectedSessionId ?? null;
  const followItem: vscode.QuickPickItem & { sessionId: string | null } = {
    label: "$(sync) Follow latest (auto)",
    description: pinnedId ? "" : "current",
    sessionId: null,
  };
  const items: (vscode.QuickPickItem & { sessionId: string | null })[] = [
    followItem,
    ...sessions.map((s) => ({
      label: s.title,
      description: `${s.turns} ${s.turns === 1 ? "turn" : "turns"} · ${relativeTime(s.modifiedMs)}`,
      picked: s.id === pinnedId,
      sessionId: s.id,
    })),
  ];

  const choice = await vscode.window.showQuickPick(items, {
    title: "Chat LandMarks — switch session",
    placeHolder: "Pick a session to pin, or follow the latest",
  });
  if (!choice) return;

  uiPrefs = { ...uiPrefs, selectedSessionId: choice.sessionId };
  persistUiPrefs(uiPrefs);
  // Switching sessions: cancel any in-flight explains and clear reflection so nothing from the old
  // session posts into the new one.
  cancelAllExplains();
  clearReflection(true);
  // Show the loading state immediately (clears the old session's content while the new one loads).
  panel?.webview.postMessage({ type: "loading", reason: "switch" });
  if (extContext) await refresh(extContext);
}

function relativeTime(ms: number): string {
  const diff = Date.now() - ms;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function baseName(p: string): string {
  const clean = p.replace(/[\\/]+$/, "");
  const idx = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

function fileUri(p: string): string {
  if (p.startsWith("file://")) return p;
  try {
    return vscode.Uri.file(p).toString();
  } catch {
    return p;
  }
}

/**
 * Collects candidate session files for the CURRENT workspace only (decision #15: reflect the
 * current workspace's active session — never other workspaces' chats). Machine-wide scanning is a
 * last resort used only when no folder is open (no workspace to scope to), for demo/dev convenience.
 */
async function gatherSessionFiles(context: vscode.ExtensionContext, quiet = false): Promise<SessionFile[]> {
  const diag: string[] = [];
  const storage = context.storageUri;
  diag.push(`storageUri = ${storage ? storage.fsPath : "(undefined – no folder open in this window)"}`);
  diag.push(`globalStorageUri = ${context.globalStorageUri.fsPath}`);

  if (storage) {
    // Scope strictly to this workspace's own chatSessions directory.
    const workspaceDir = vscode.Uri.joinPath(storage, "..", "chatSessions").fsPath;
    const scoped = await listSessionFiles(workspaceDir);
    diag.push(`workspace chatSessions [${workspaceDir}] -> ${scoped.length} file(s)`);
    if (!quiet) finishDiag(diag, scoped.length, 1);
    return scoped;
  }

  // No folder open ⇒ no workspace to scope to. Fall back to machine-wide (demo/dev only).
  const roots = new Set<string>([
    vscode.Uri.joinPath(context.globalStorageUri, "..", "..", "workspaceStorage").fsPath,
    ...defaultWorkspaceStorageRoots(),
  ]);
  const byPath = new Map<string, SessionFile>();
  for (const root of roots) {
    const found = await listAllSessionFiles(root);
    diag.push(`(no-folder fallback) scan [${root}] -> ${found.length} file(s)`);
    for (const file of found) if (!byPath.has(file.path)) byPath.set(file.path, file);
  }
  const all = [...byPath.values()];
  if (!quiet) finishDiag(diag, all.length, roots.size);
  return all;
}

function finishDiag(diag: string[], total: number, rootCount: number): void {
  lastDiagnostics = diag;
  log("[gatherSessionFiles]");
  for (const line of diag) log("  " + line);
  log(`  => ${total} candidate session file(s) across ${rootCount} root(s)`);
}

async function loadOutcome(
  currentPath: string | null,
): Promise<{ session: Session; notice: { kind: string } | null }> {
  if (!currentPath) return { session: EMPTY_SESSION, notice: null };
  try {
    const raw = await fs.readFile(currentPath, "utf8");
    const session = parseTranscript(raw);
    if (session.version > KNOWN_MAX_VERSION) {
      return { session, notice: { kind: "unknownVersion" } };
    }
    return { session, notice: null };
  } catch {
    return { session: EMPTY_SESSION, notice: { kind: "unreadable" } };
  }
}

/** Cheap per-session metadata for picking/listing, cached by mtime+size (read + replay only, no turn mapping). */
async function loadMeta(file: SessionFile): Promise<SessionMetaResult> {
  const token = cacheToken(file);
  const cached = metaCache.get(file.path);
  if (cached && cached.token === token) return cached.result;

  let result: SessionMetaResult;
  try {
    const raw = await fs.readFile(file.path, "utf8");
    const meta = parseSessionMeta(raw);
    result = { meta, notice: meta.version > KNOWN_MAX_VERSION ? { kind: "unknownVersion" } : null };
  } catch {
    result = {
      meta: { version: 0, sessionId: sessionIdOf(file.path), title: "", turnCount: 0 },
      notice: { kind: "unreadable" },
    };
  }
  metaCache.set(file.path, { token, result });
  return result;
}

/** Fully parses one session, cached by mtime+size (used only for the session actually displayed). */
async function loadOutcomeCached(
  file: SessionFile,
): Promise<{ session: Session; notice: { kind: string } | null }> {
  const token = cacheToken(file);
  const cached = sessionCache.get(file.path);
  if (cached && cached.token === token) {
    const notice = cached.session.version > KNOWN_MAX_VERSION ? { kind: "unknownVersion" } : null;
    return { session: cached.session, notice };
  }
  const outcome = await loadOutcome(file.path);
  // Cache only successful parses; keep the map bounded with simple insertion-order eviction.
  if (outcome.session.turns.length > 0 || outcome.notice?.kind === "unknownVersion") {
    sessionCache.set(file.path, { token, session: outcome.session });
    while (sessionCache.size > SESSION_CACHE_MAX) {
      const oldest = sessionCache.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      sessionCache.delete(oldest);
    }
  }
  return outcome;
}

function debounce<T extends any[]>(fn: (...args: T) => void, ms: number): (...args: T) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: T) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/**
 * Throttle that fires on the LEADING edge (immediately on the first call after an idle gap) and again on
 * the TRAILING edge if more calls arrived during the window. Used for the session file watcher so a newly
 * entered prompt (and its "Generating…" indicator) appears at once, while the flurry of streaming writes
 * that follow stays coalesced to ~one refresh per window.
 */
function leadingThrottle<T extends any[]>(fn: (...args: T) => void, ms: number): (...args: T) => void {
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: T) => {
    const now = Date.now();
    if (now - last >= ms) {
      last = now;
      fn(...args);
    } else if (!timer) {
      timer = setTimeout(() => {
        timer = undefined;
        last = Date.now();
        fn(...args);
      }, ms - (now - last));
    }
  };
}

function makeNonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let nonce = "";
  for (let i = 0; i < 32; i++) nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  return nonce;
}
