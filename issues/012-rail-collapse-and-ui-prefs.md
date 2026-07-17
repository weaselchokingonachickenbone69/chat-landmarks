# Rail collapse + UI-preferences persistence

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Make the bookmarks rail collapsible so the conversation can use the full width. Add a toolbar toggle
labeled with a bookmark icon and a live count of the current session's bookmarks, plus a chevron in the
rail header; both drive one shared state. Collapsed means the rail is fully hidden. The rail defaults to
collapsed, and its state persists across a full close and reopen (a small UI-preferences store in the
extension's global storage, separate from the bookmark store). Because the star lives on each card,
creating bookmarks still works while the rail is collapsed.

See the PRD "v1 UI Refinements" → Implementation Decisions (rail collapse; persistence of UI preferences).

## Acceptance criteria

- [ ] A toolbar toggle shows a bookmark icon plus the live count of the current session's bookmarks.
- [ ] The toolbar toggle and a rail-header chevron both collapse/expand the rail (shared state).
- [ ] Collapsing fully hides the rail so the conversation gets the full width.
- [ ] The rail defaults to collapsed on first run.
- [ ] The collapsed/expanded state persists across a full close and reopen of the panel.
- [ ] Bookmarks can be created (star on a card) while the rail is collapsed, and the count updates.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 53
- User story 54
- User story 55
- User story 56
- User story 73
