## Parent PRD

`prd/chat-landmarks-v5.md`

## What to build

The settings page shell and its mode (Slice 2, part 1), consuming the settings model from
`issues/041-settings-model-persistence.md`. Add a small persistent **gear in the bottom-left corner** that
opens a **full-view settings mode** in the same pane (reusing the group focus-view mode-swap pattern), with a
clear close/back to the normal conversation. The page renders the settings grouped into Behavior, AI Explain,
and Appearance sections with native VS Code theming; controls reflect the current settings. Changes **apply
live and auto-save** (debounced) with no Save/Cancel; a global **"Restore defaults"** button (with a confirm)
resets everything. Opening settings **exits** any transient mode (group focus / range-select) and returns to
the normal conversation on close. The gear is **hidden during range-select** and **visible during a group
focus view**. The host loads settings on activation, sends them to the webview, and persists changes.
Individual setting effects are wired in issues 044 and 045; this slice establishes the page, its controls, and
round-trip persistence.

See PRD → "Settings surface", "Settings page interaction", "Message flow", and story-set "the settings page".

## Acceptance criteria

- [ ] A bottom-left gear opens the settings full-view; a clear control closes it back to the conversation.
- [ ] The page shows all settings grouped (Behavior / AI Explain / Appearance), themed to match the companion.
- [ ] Editing a control applies live and auto-saves; reopening the page (or reloading) shows the persisted values.
- [ ] "Restore defaults" (with a confirm) resets all controls to defaults and persists.
- [ ] Opening settings exits a group focus view / range-select; closing returns to the normal conversation.
- [ ] The gear is hidden during range-select and present during a group focus view.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/041-settings-model-persistence.md`

## User stories addressed

- User stories 1, 2, 3, 4, 5, 6, 28, 29, 30, 31, 32, 34
