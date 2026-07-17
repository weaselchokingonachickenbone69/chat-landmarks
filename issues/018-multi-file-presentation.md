## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

The presentation rules that keep a multi-file turn calm and scannable inside the (often narrow) companion
pane:

- **Per-file collapse** — when a turn touched multiple files, each file's diff is **collapsed by default**,
  showing only its stat line (badge + basename + `+adds −dels`); clicking a file toggles its diff.
- **Single-file auto-expand** — when a turn touched **exactly one** file, that file's diff is **expanded
  automatically** so the common case needs no extra click.
- **Large-diff cap** — a very large diff is truncated with a **"show N more lines"** control so a huge
  rewrite doesn't flood the card; the cap threshold is a builder concern (oversized handling) so it is
  testable.

This is mostly webview/presentation glue over the modules from issues 016–017, plus the Unified Diff
Builder's oversized-cap behavior. See PRD → Implementation Decisions (Interaction contracts: inline diff)
and Testing Decisions (Unified Diff Builder oversized cap).

## Acceptance criteria

- [ ] A turn touching multiple files shows each file collapsed to its stat line by default; clicking a file expands/collapses just that file's diff.
- [ ] A turn touching exactly one file auto-expands that file's diff.
- [ ] A diff longer than the cap renders truncated with a working "show N more lines" control that reveals the rest.
- [ ] The oversized-cap behavior of the diff builder is covered by a unit test.
- [ ] Behavior degrades cleanly for created/deleted/renamed rows from issue 017 (collapsed stat line still shown).
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`

## User stories addressed

- User story 82
- User story 83
- User story 84
