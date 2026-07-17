## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

The v2 walking skeleton (tracer bullet): an end-to-end path that makes a single turn's **code changes**
visible inline in the companion. Expanding a turn that **modified a file** reveals a collapsed-by-default
**"Code changes (N files) ›"** disclosure below the answer; expanding it lists the changed file(s) with a
basename, muted path, and `+adds −dels`, and clicking a file shows its **unified, syntax-highlighted diff**
rendered in our webview — the exact **before→after of that turn**, not the cumulative session.

This slice must cut through every layer, establishing the three deep modules and their wiring:

- **Edit Reconstructor** (`applyEdits(before, operations) → after`) — pure VS Code range-edit engine
  (1-based, end-exclusive, append-past-end, column clamp; sequential per operation; right-to-left within an
  edit set). This is the spike-validated engine.
- **Code-Timeline Adapter** (`parseEditingSession(bytes, resolveBlob?) → CodeTimeline`) — anti-corruption
  layer over `chatEditingSessions/<sessionId>/state.json` (version 2). Groups `operations` by
  `requestId` + `uri`, extracts `before` from `fileBaselines["<uri>::<requestId>"]`, computes `after` via the
  Edit Reconstructor, and emits `FileChange { uri, kind, before, after, adds, dels }`. Also exposes a **cheap
  eager summary** (`changedRequestIds` + per-request file count) computed without building diffs, used here
  for the "(N files)" header count. This slice implements the **modified-file** path; other kinds arrive in
  issue 017.
- **Unified Diff Builder** (`buildUnifiedDiff(before, after, kind) → DiffModel`) — pure; ordered hunks of
  context/added/removed lines with `adds`/`dels` counts.

Wiring: locate the editing-session file for the currently-selected session; on session load compute the
cheap summary; handle a webview `requestCodeChanges(requestId)` message by **lazily** reconstructing that
turn's `FileChange[]` and returning it; render the disclosure + inline unified diff. Refresh reuses v1's
turn-complete cycle (no separate editing-session watcher). See PRD → Implementation Decisions (Data source &
reconstruction; Modules; Interaction contracts) and Testing Decisions (modules 1–3).

## Acceptance criteria

- [ ] Expanding a turn that modified ≥1 file shows a `Code changes (N files) ›` section below the answer, collapsed by default; turns with no changes show no section.
- [ ] Expanding the section lists each changed file with basename, muted path, and `+adds −dels`.
- [ ] Clicking a modified file reveals a unified, syntax-highlighted diff of that turn's exact before→after.
- [ ] The diff is reconstructed **lazily** (only when the section is opened), reusing v1's turn-complete refresh; loading a large session is not slowed by diffing.
- [ ] `applyEdits` is byte-exact on: single-line replace, multi-edit set (right-to-left), multi-operation turn (epoch order), append-past-end, and full-file replacement — covered by unit tests.
- [ ] `parseEditingSession` returns correct `FileChange[]` per `requestId` and a correct cheap summary for the modified-file case — covered by golden `state.json` fixture tests.
- [ ] `buildUnifiedDiff` produces correct hunks and `adds/dels` for a modify and an identical (empty-diff) case — covered by unit tests.
- [ ] All 46 existing v1 tests remain green.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 74
- User story 75
- User story 76
- User story 77
- User story 78
- User story 79
- User story 80
- User story 81
- User story 85
- User story 94
- User story 100
- User story 101
