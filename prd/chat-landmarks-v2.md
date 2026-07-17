# PRD — Chat LandMarks v2: "Show code changes"

> Status: **BUILT** (all 9 issues 016–024 implemented; deep modules TDD'd, 78 tests green, typecheck clean,
> `chat-landmarks-0.2.0.vsix` packaged, buildTag **V2-1**). HITL polish (issue 024) awaits the user's live
> visual review. Design produced by a grill-me round (decisions **V2-1 … V2-12** in the session `plan.md`)
> and validated by a read-only reconstruction spike (`files/spike-codediff2.js`): **298 byte-exact
> reconstructions**, 97% faithful "before" extraction, correct created/deleted/modified handling, joined to
> turns by `requestId`. Later stages (v3 Explain, v4 ranges/multi-select, cross-session library) remain Out
> of Scope.

## Problem Statement

When I use Copilot Chat on a real task, the model doesn't just talk — it **edits my code**. After a long
session I can read the conversation in the v1 companion, but I still can't easily see *what each turn
actually did to my files*. Copilot's own panel shows edits as they stream past and then buries them; going
back to understand "which prompt produced this change, and exactly what did it change" means scrolling,
guessing, and cross-referencing git. The single most important thing about an agentic coding session — the
link between a request and the concrete diff it caused — is invisible once the moment passes. I also can't
tell, while scanning the table of contents, *which* turns changed code at all, and if I want to look at a
different past conversation I have no way to switch to it — the companion only ever shows whatever session
was most recently active.

## Solution

Chat LandMarks v2 makes each turn's **code changes** a first-class, inspectable part of the companion, while
keeping the companion strictly **read-only and local**. When I expand a turn, a calm, collapsed-by-default
**"Code changes (N files) ›"** section appears beneath the answer. Expanding it lists the files that turn
touched — each with a git-style badge (new / deleted / renamed / modified) and `+adds −dels` counts — and
clicking a file reveals a **unified, syntax-highlighted diff inline**, right beside the prompt that caused
it. The diff shows the exact **before→after of that specific turn** (not the whole session), reconstructed
from Copilot's editing-session data. For deeper inspection, each file offers **"open full diff ↗"** into VS
Code's real side-by-side diff editor (read-only), plus "open current file" and "copy." Where a file has
drifted since the turn (I edited it later, or accepted/rejected differently), a subtle **"changed since"**
hint appears and I can **compare to the current file ("Now")** on demand.

So I don't have to open every turn to find the ones that matter, collapsed cards carry a **subtle ✎ glyph**
marking the turns that changed code, so the table of contents shows at a glance where the real work
happened.

Finally, the header's session name becomes a **switcher**: clicking it opens a native picker of the current
workspace's sessions; choosing one **pins** the companion to it (so it stops auto-jumping to a newer
session), and a **"↺ Follow latest (auto)"** entry returns to the default auto-follow behavior.

Nothing is ever written to my code or to Copilot's data; v2 reads Copilot's local editing-session files and
the current files on disk, and offers no accept/reject/apply/revert — that remains Copilot's job.

## User Stories

74. As a developer, I want a "Code changes (N files)" section on an expanded turn, so that I can see what that turn changed to my code right beside what it said.
75. As a developer, I want that section collapsed by default, so that a turn stays calm until I ask to see its changes.
76. As a developer, I want the section header to show how many files the turn changed, so that I know the scope before expanding it.
77. As a developer, I want expanding the section to reveal a per-file list, so that I can see exactly which files the turn touched.
78. As a developer, I want each file row to show its basename, a muted path, and `+added / −removed` counts, so that I can gauge each change at a glance.
79. As a developer, I want to click a file row to reveal its diff inline, so that I can read the change without leaving the companion.
80. As a developer, I want the diff rendered as a unified (single-column) red/green diff, so that it stays readable in a narrow pane docked beside Copilot.
81. As a developer, I want the diff syntax-highlighted by language, so that it's as legible as code in the editor.
82. As a developer, I want each file's diff collapsed by default (just its stat line), so that a multi-file turn doesn't flood the card.
83. As a developer, I want a turn that changed exactly one file to auto-expand that file's diff, so that the common case needs no extra click.
84. As a developer, I want very large diffs capped with a "show N more lines" control, so that a huge rewrite doesn't overwhelm the card.
85. As a developer, I want the diff to show the exact before→after of that specific turn, so that I see what the turn itself changed, not the cumulative session.
86. As a developer, I want an optional "compare to current file (Now)" toggle per file, so that I can see whether the turn's change survived later edits.
87. As a developer, I want that "Now" comparison computed only when I ask for it, so that the tool stays fast by default.
88. As a developer, I want a subtle ✎ glyph on collapsed cards for turns that changed code, so that I can scan the table of contents for the turns that touched my code.
89. As a developer, I want that glyph to carry no number and not shift the prompt text, so that the collapsed stack stays clean (honoring v1's minimal-card rule).
90. As a developer, I want the ✎ glyph only on turns that actually changed files, so that it's a meaningful navigation signal.
91. As a developer, I want created files shown with a "new file" badge and a summarized, collapsed body, so that a new 500-line file doesn't explode the card.
92. As a developer, I want deleted files shown with a "deleted" badge, so that I can see what the turn removed.
93. As a developer, I want renamed or moved files labelled as a rename with the old→new path, so that I understand structural changes.
94. As a developer, I want modified files shown as a normal unified diff, so that I can read the edits precisely.
95. As a developer, I want a subtle "changed since" hint on a file whose on-disk content no longer matches the turn's result, so that I know the change was later altered.
96. As a developer, I want the drift check computed only for the turn I'm currently viewing, so that the tool stays fast on big sessions.
97. As a developer, I want a file that has since been deleted or moved to read "no longer present," so that the hint stays honest.
98. As a developer, I want a turn whose detailed edit history has been pruned to still list the files it changed, so that I keep navigation even when the diff can't be rebuilt.
99. As a developer, I want an honest "detailed diff unavailable — editing history not retained" note in that case, so that the tool never looks broken or misleads me.
100. As a developer, I want a turn's code changes ready as soon as the turn completes, so that I can review them right after Copilot finishes.
101. As a developer, I want a turn's diff reconstructed only when I open its code-changes section, so that loading a big session stays fast.
102. As a developer, I want an "open full diff ↗" action per file, so that I can inspect the change in VS Code's real side-by-side diff editor when I want full context.
103. As a developer, I want that full diff to open as read-only virtual documents, so that I can't accidentally corrupt anything and it works even after the file changed.
104. As a developer, I want an "open current file" action per file, so that I can jump to the live file when I want to keep working.
105. As a developer, I want to copy a file's diff or its resulting ("after") content, so that I can paste it elsewhere.
106. As a developer, I want no accept/reject/apply/revert buttons anywhere, so that the companion stays a safe read-only lens and doesn't shadow Copilot's own controls.
107. As a developer, I want binary or oversized files (images, lockfiles, minified) shown as a badge with "diff not shown," so that they don't dump garbage into the view.
108. As a developer, I want to click the session name in the header to switch sessions, so that I can review a different past conversation without hunting through files.
109. As a developer, I want the session picker to list the current workspace's sessions with title, turn count, and relative time, so that I can recognize the one I want.
110. As a developer, I want picking a session to pin the view to it, so that it stops jumping to a newer session while I'm investigating.
111. As a developer, I want a "↺ Follow latest (auto)" entry at the top of the picker, so that I can return to automatic tracking of my active session.
112. As a developer, I want auto-follow to remain the default, so that opening the companion still just shows the session I'm working in.
113. As a developer, I want my explicit session pick remembered across reloads, so that a reload doesn't drop me back to auto mid-investigation.
114. As a developer, I want empty placeholder sessions hidden from the picker, so that I never land on a blank session.
115. As a developer, I want the picker scoped to the current workspace only, so that I don't see unrelated projects' conversations.
116. As a developer, I want the diff and badge colors to follow my active VS Code theme (including light mode), so that it looks native without configuration.
117. As a developer, I want the entire code-changes feature to remain local and read-only, so that pointing the companion at a proprietary repo stays safe.

## Implementation Decisions

### Data source & reconstruction (spike-validated)

- **Single source of truth = Copilot's editing-session file** `chatEditingSessions/<sessionId>/state.json`
  (format `version: 2`), located alongside the workspace's `chatSessions/<sessionId>.jsonl` that v1 already
  reads. The editing-session `<sessionId>` matches the transcript session id, so the companion looks it up
  from the currently-selected session. Content blobs live in a sibling `contents/` directory.
- **git and VS Code Local History are DROPPED** as sources (the plan originally listed them). The spike
  proved the editing-session already yields a faithful per-turn before/after, and the current file on disk
  yields "Now," so no third source is needed for v2.
- **Per-turn attribution** uses `requestId` as the join key: every edit `operation` in the editing-session
  is tagged with the `requestId` of the turn that produced it, and this is the **same stable id v1 anchors
  bookmarks on**. Reconstruction per (turn, file):
  - `before` = the inline baseline content stored at `fileBaselines["<uri>::<requestId>"]`, or the empty
    string when the operation set includes a `create` (a newly created file has no baseline).
  - `after` = `before` with the turn's `textEdit` operations applied — **operations in ascending epoch
    order (each applied to the prior result); edits within one operation applied right-to-left** on original
    coordinates. A `delete` operation yields an empty `after`.
  - Ranges are VS Code ranges (1-based line, 1-based column, end-exclusive); a start/end line one past the
    document end means "append at end"; columns are clamped to line length.
- Operation types observed in real data and handled: `textEdit`, `create`, `delete`. Rename is **not** an
  explicit type; rename detection is **best-effort** (may present as a delete + create pair).

### Modules (deep, testable — the v2 logic core)

- **Edit Reconstructor** — a pure text engine. Interface: `applyEdits(beforeText, operations) → afterText`.
  Encapsulates VS Code range semantics (1-based, end-exclusive, append-past-end, column clamping),
  sequential-per-operation application, and right-to-left application within an edit set. This is the exact
  byte-correct engine the spike validated; it is the highest-value test target after the transcript parser.
- **Code-Timeline Adapter** — the anti-corruption layer for the editing-session, mirroring v1's transcript
  parser. Interface (roughly): `parseEditingSession(bytes, resolveBlob?) → CodeTimeline`, where the
  `CodeTimeline` exposes, per `requestId`, a list of `FileChange { uri, kind, before, after, adds, dels }`
  with `kind ∈ {created, deleted, modified, renamed, binary, oversized}`. It also exposes a **cheap
  summary** (`changedRequestIds` and per-request file count) computed without building diffs, to drive the
  ✎ glyph and the "Code changes (N files)" header eagerly. Full `before/after` reconstruction is done
  **lazily per turn**. All editing-session schema knowledge is isolated here; unknown/newer formats degrade.
- **Unified Diff Builder** — pure. Interface: `buildUnifiedDiff(before, after, kind) → DiffModel` producing
  ordered hunks of context/added/removed lines with `adds`/`dels` counts, honoring created (all-additions),
  deleted (all-removals), binary, and oversized (capped) cases. Drives inline rendering and copy.
- **Session Selector (extended)** — extends v1's pure `pickCurrentSession` with pinning. Interface:
  `chooseSession(candidates, { pinnedSessionId }) → { sessionId, mode: 'auto' | 'pinned' }`. When a pin is
  present and still exists among candidates, it wins; otherwise auto-follow (most-recent non-empty) applies,
  and a stale pin falls back to auto. Pure and unit-tested.
- **Drift Detector** — pure. Interface: `detectDrift(afterText, currentDiskText | null) → 'same' | 'changed'
  | 'missing'`. Small but pinned by tests because it powers the "changed since" hint (V2-7).

### Modules (shallow, presentation/glue — not unit-tested)

- **Webview code-changes UI** — the "Code changes (N files) ›" disclosure inside the expanded card, the
  per-file rows (badge + path + `+/−`), the inline unified-diff DOM (themed red/green, syntax-highlighted
  via the existing highlight.js enrich bundle), per-file collapse, single-file auto-expand, the "show N more
  lines" cap, the "compare to Now" toggle, the "changed since" hint, and the ✎ glyph on collapsed cards.
- **Diff virtual-document provider** — a `TextDocumentContentProvider` on a custom read-only scheme that
  materializes a turn's `before` and `after` as virtual documents so **"open full diff ↗"** can invoke VS
  Code's native diff editor (the real file has usually drifted, so virtual docs are required).
- **Extension controller wiring** — resolves the editing-session path for the selected session, computes the
  eager change-summary on load, handles a webview `requestCodeChanges(requestId)` message by lazily
  reconstructing and returning that turn's `FileChange[]`, handles `compareToNow` / drift by reading the
  current file, registers the header **session picker** (native QuickPick, pin/auto, remembered pin), and
  the per-file `openFullDiff` / `openFile` / `copy` commands. Refresh piggybacks on v1's turn-complete
  refresh cycle (no separate watcher on the editing-session).

### Interaction & UI contracts

- **Expanded turn** gains a `Code changes (N files) ›` disclosure **below the answer**, collapsed by
  default; it is absent on turns that changed no files.
- **File row** = git-style badge (`＋ new` / `－ deleted` / `→ renamed A→B` / modified) + basename + muted
  path + `+adds −dels`. Row click toggles the inline diff. A **single-file** turn auto-expands that diff.
- **Inline diff** = unified, red/green, syntax-highlighted, collapsed-by-default per file, capped with "show
  N more lines"; created/deleted bodies are summarized and collapsed (never auto-dumped).
- **Per-file actions** (read-only only): `open full diff ↗` (native diff of read-only virtual before/after
  docs), `open current file`, `copy` (diff or after-content). **No** accept/reject/apply/revert.
- **Drift**: when a viewed file's on-disk content ≠ its `after`, show a muted "changed since" marker and
  enable "compare to Now"; if the file is gone, show "no longer present." Computed only for the
  currently-expanded turn's files.
- **Collapsed card**: a subtle, number-less ✎ glyph in the existing top-right star cluster on
  code-changing turns; no text reflow.
- **Header session name** = a click target opening a native QuickPick of the **current workspace's
  non-empty** sessions (title · turn count · relative time), plus a top **"↺ Follow latest (auto)"** item.
  Picking pins; pin is persisted; auto-follow is the default.

### Persistence contract

- The **pinned session id** is stored in the existing UI-preferences store (the same durable global
  location v1 uses for rail state/width) as an additional field, so a manual pick survives reloads. Bookmark
  storage is unchanged.

### Privacy / safety contract

- v2 performs **no network I/O and no telemetry**, adds **no writes** to code or to Copilot's data, and
  exposes **no mutating actions**. It reads the editing-session files and current on-disk files only.
  Read-only is preserved end-to-end, including the native diff (virtual read-only documents).

## Testing Decisions

**What makes a good test here (unchanged from v1):** exercise **external behavior through a module's public
interface**, asserting on stable outputs, never on private helpers or exact DOM. The risky logic lives in
**pure, deep modules** testable with no VS Code host and no webview.

**Modules committed to tests in v2:**
1. **Edit Reconstructor** — the highest-value new target. Golden tests over representative operation sets:
   single-line replace, multi-edit set (right-to-left correctness), multi-operation turn (sequential epoch
   order), append-past-end insertion, full-file replacement, create (empty before), delete (empty after),
   and column-overflow clamping. Assertions are **byte-exact** `after` strings. This mirrors the spike's
   validated engine and is the conceptual sibling of the transcript-parser suite.
2. **Code-Timeline Adapter** — tested with **golden `state.json` fixtures** (trimmed from real
   editing-sessions: single-file modify, multi-file turn, created file, deleted file, a turn absent from the
   timeline → empty, and a malformed/newer version → graceful degrade). Assertions: correct `FileChange[]`
   per `requestId`, correct `kind` classification, correct `before/after`, correct cheap summary
   (`changedRequestIds` + file counts) without diffing. These fixtures double as **regression canaries** for
   Copilot editing-session format changes.
3. **Unified Diff Builder** — pure-function tests: correct hunks and `adds/dels` for a small modify,
   all-additions for created, all-removals for deleted, an identical before/after → empty diff, and the
   oversized cap. Assertions on the structured diff model, not rendered HTML.
4. **Session Selector (pinning)** — extends the existing `pickCurrentSession` tests: pin present and valid →
   pinned; pin stale/missing → auto fallback; no pin → v1 auto behavior unchanged; empty sessions excluded.
5. **Drift Detector** — tiny pure tests: equal → `same`; different → `changed`; null disk → `missing`.

**Not unit-tested in v2 (by decision):** the webview code-changes DOM/rendering, the diff virtual-document
provider, the QuickPick session picker, and the controller wiring/lazy-load messaging. These are shallow and
change often; they are validated manually in the Extension Development Host and by the existing headless
smoke path, consistent with v1.

**Prior art:** the golden-fixture approach mirrors both the v1 transcript-parser suite and the read-only
`spike-codediff2.js` reconstruction spike (which already replayed real editing-sessions and asserted
byte-exact reconstruction) — that spike is the direct template for the Edit Reconstructor and Code-Timeline
Adapter test suites.

**Regression guard:** all 46 existing tests must stay green; v2 adds modules and extends session selection
without changing parsing, response mapping, bookmarking, filtering, or markdown rendering.

## Out of Scope

- **v3 — Explain:** an AI summary of a turn (prompt, answer, code changes, and why) via VS Code's Language
  Model API. v2 shows raw diffs only; no LLM is involved.
- **v4 — Ranges / chapters / multi-select:** contiguous multi-turn selection and a collective **range diff**
  (checkpoint-before-first → checkpoint-after-last). v2 is strictly **single-turn**.
- **Write actions of any kind** — accept, reject, apply, revert, stage, or edit. The companion never mutates
  code or Copilot data.
- **git and VS Code Local History** as diff sources (explicitly dropped for v2; possible far-future fallback
  only if editing-sessions prove unreliable in the wild).
- **Non-text resources** — notebooks, binary files, and non-`file://` resources get a badge/summary, not a
  diff.
- **Cross-session code-change search or a global changes library** (the cross-session library remains a
  later stage).
- **Live token-by-token / mid-turn streaming** of edits — v2 reconstructs a turn's changes once it completes
  (retrospective), reusing v1's turn-complete refresh.
- **Reviving v1's "passive editor decoration"** idea (old decision #22): superseded — v2 renders in the
  companion and only navigates to files on an explicit user click.

## Further Notes

- **North star (continued):** make the agentic process **legible** — v1 made the *conversation* legible; v2
  fuses each turn with **the exact diff it caused**, which is the aspirational payoff called out since the
  first design round.
- **Spike validation (already done, read-only):** `files/spike-codediff2.js` reconstructed per-turn
  before/after across 10 real editing-sessions (288 turn×file units): **298 byte-exact matches** against
  independent oracles, **97%** faithful "before" extraction (vs the session-start blob), and correct
  MODIFIED/CREATED/DELETED handling demonstrated end-to-end. The chain/final oracles matching at ~71–76% is
  **legitimate post-turn drift** (later manual/accept-reject edits), which *validates* the "changed
  since"/"compare to Now" features rather than indicating reconstruction error. Nothing was written to
  Copilot's data.
- **Reconstruction is self-contained:** `before` and `after` come from the editing-session `state.json`
  (inline baselines + operations); content blobs are needed only for the "open full diff ↗" oracle and for
  `initialFileContents`. A full lazy reconstruct per opened turn is cheap; whole-session eager diffing is
  deliberately avoided.
- **Risk posture:** read-only means v2 cannot corrupt Copilot or the user's code. The editing-session format
  is newer/higher-risk than the conversation format, so the Code-Timeline Adapter isolates all of that
  schema knowledge behind one interface, with golden fixtures as canaries and graceful degrade to the
  file-list-only fallback.
- The full decision log (V2-1 … V2-12 with rationale) and the spike log live in the session `plan.md`.
