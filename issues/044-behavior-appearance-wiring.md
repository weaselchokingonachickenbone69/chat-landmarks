## Parent PRD

`prd/chat-landmarks-v5.md`

## What to build

Wire the behavior and appearance settings to real effects (Slice 2, part 2), consuming the settings page from
`issues/043-settings-page-shell.md`. Four settings become live:

- **Confirm before deleting** now reads from `settings.json` (the delete-confirmation gate consults settings,
  not the VS Code configuration); the native `package.json` configuration contribution is removed.
- **Double-click to rename** — when off, the bookmark-name double-click does nothing special (text stays
  selectable) and rename remains available via the Contents-pane pencil; other double-click gestures are
  unaffected.
- **Contents-pane startup** — when the companion opens, "open"/"closed" force the pane state; "remember" uses
  the persisted open state (today's behavior). In-session open/close still updates the persisted state.
- **Accent intensity** — Subtle / Default / Vivid scales a small set of accent CSS custom properties (opacity
  multipliers on the ambient washes/tints only), previewing live. The gold star and semantic colored borders
  stay full-strength.

See PRD → "Behavior wiring", "Appearance wiring", and story-set for stories 7-10, 25-27.

## Acceptance criteria

- [ ] Toggling confirm-before-delete off deletes bookmarks/groups without a prompt; on prompts (native setting gone).
- [ ] Turning off double-click-to-rename stops the card rename gesture while keeping text selectable and the Contents-pane rename working.
- [ ] Contents-pane startup "open"/"closed" force the pane on companion open; "remember" restores last state.
- [ ] Accent intensity changes the ambient washes/tints live across all three stops; the star and semantic borders are unchanged.
- [ ] Each setting persists and reapplies after a reload.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/043-settings-page-shell.md`

## User stories addressed

- User stories 7, 8, 9, 10, 25, 26, 27, 33
