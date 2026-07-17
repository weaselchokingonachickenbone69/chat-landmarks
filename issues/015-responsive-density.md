# Responsive density — condense to icons when narrow

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Keep the companion clean and native at any size. It stays comfortable (text buttons, roomy spacing) at
normal width, and below a width breakpoint it condenses: tighter padding and toolbar buttons reduced to
icon-only with tooltips (Collapse-all, Expand-all, and the Bookmarks toggle). Everything is themed with VS
Code's own spacing, typography, and color variables so it reads as native. Final spacing values are tuned
by eye after seeing it live.

See the PRD "v1 UI Refinements" → Implementation Decisions (responsive density).

## Acceptance criteria

- [ ] At normal width the toolbar shows comfortable text buttons.
- [ ] Below a width breakpoint, toolbar buttons condense to icon-only with tooltips and padding tightens.
- [ ] The filter input continues to flex and remains usable when narrow.
- [ ] The header, filter bar, and toolbar wrap or condense without overflowing or overlapping.
- [ ] The layout uses VS Code theme variables and reads as native in light and dark themes.
- [ ] Verified at several widths in the Extension Development Host; spacing tuned after live review.

## Blocked by

- Blocked by `issues/009-turn-card-redesign.md`
- Blocked by `issues/012-rail-collapse-and-ui-prefs.md`

## User stories addressed

- User story 72
