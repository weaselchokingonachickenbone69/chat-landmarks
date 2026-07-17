## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

A live visual review + polish pass over the whole code-changes UI, mirroring v1's UI-refinement rounds.
This slice is **HITL**: the final look is tuned by eye in the Extension Development Host against real
sessions, in both dark and light themes.

- **Theme-native diff colors** — added/removed/context lines, badges (new/deleted/renamed/modified), the ✎
  glyph, the "changed since" hint, and the disclosure chrome all use VS Code's own theme variables so they
  match the active theme, including **light mode** and custom themes. No hardcoded colors.
- **Density & legibility** — spacing, badge sizing, stat-line alignment, and the "show N more lines" control
  are tuned so the code-changes section reads cleanly at both normal and narrow pane widths (consistent with
  v1's responsive density).
- **Read-only/local reassurance** — the UI reads unmistakably as a safe, read-only lens (no controls that
  imply mutation), reinforcing the safety contract.

See PRD → Implementation Decisions (Interaction contracts; theming) and User Stories 116–117. This is the
capstone; it depends on the code-change surfaces (diffs, badges, drift, actions) already existing.

## Acceptance criteria

- [ ] All code-changes colors (diff lines, badges, ✎ glyph, drift hint) derive from VS Code theme variables; no hardcoded hex that breaks in light mode.
- [ ] The code-changes UI is verified by eye in both a dark and a light theme in the Extension Development Host and looks native in both.
- [ ] Density/spacing reads cleanly at normal and narrow pane widths; the "show N more lines" control and stat lines align correctly.
- [ ] The UI presents no affordance implying mutation (upholding read-only).
- [ ] All existing tests remain green (this is a presentation pass; no deep-module logic changes).

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`
- Blocked by `issues/017-file-operation-kinds-badges.md`
- Blocked by `issues/020-drift-awareness-changed-since.md`
- Blocked by `issues/021-readonly-file-actions-and-binary-guard.md`

## User stories addressed

- User story 116
- User story 117
