# Rail resize + responsive auto-collapse

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Let the user set how much space the rail takes, and keep the layout sane when the pane gets narrow. Add a
draggable splitter on the conversation/rail border that resizes the rail, clamped to a sensible minimum
and a maximum of about half the pane; the chosen width persists (same UI-preferences store as the collapse
state). The splitter shows a resize cursor and a hover highlight and reflows the conversation live while
dragging.

When the whole pane is dragged too narrow to hold both the rail and a usable chat width, the rail
temporarily auto-collapses to protect the conversation. This auto-collapse is a temporary override of the
user's remembered choice: when the pane widens back past the threshold, the rail returns to whatever state
the user last chose.

See the PRD "v1 UI Refinements" → Implementation Decisions (rail resize; responsive narrow-pane behavior).

## Acceptance criteria

- [ ] A draggable splitter on the conversation/rail border resizes the rail, reflowing live while dragging.
- [ ] Rail width is clamped to a sensible minimum and a maximum of roughly half the pane.
- [ ] The chosen width persists across a full close and reopen.
- [ ] The splitter shows a resize cursor and a hover highlight, and dragging it does not select text or toggle a card.
- [ ] When the pane is too narrow for both, the rail auto-collapses so the chat keeps a usable minimum width.
- [ ] Widening the pane past the threshold restores the rail to the user's last chosen state.

## Blocked by

- Blocked by `issues/012-rail-collapse-and-ui-prefs.md`

## User stories addressed

- User story 57
- User story 58
- User story 59
- User story 68
- User story 69
