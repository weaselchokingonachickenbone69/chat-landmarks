# Bookmarks rail — session-ordered table of contents + jump-to

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Add the bookmarks rail beside the conversation: a table of contents of everything bookmarked in the
current session. Rows are ordered by position in the session (not recency) so reading top-to-bottom
walks the session's key moments in narrative order. Each row shows the custom label (or the prompt
snippet if unnamed) plus the turn number.

Clicking a row scrolls the conversation to that turn and highlights it. Rename and delete affordances
appear on hover; rename reuses the same native input box from the bookmark-creation flow. When there
are no bookmarks, the rail shows a friendly empty state.

See the PRD sections "Implementation Decisions" (UI/interaction contracts — Bookmarks rail) and the
Bookmark Store from `issues/003-bookmark-turn-star-name-persistence.md`.

## Acceptance criteria

- [ ] The rail lists the current session's bookmarks ordered by their position in the session.
- [ ] Each row shows the custom label, or the prompt snippet when the bookmark is unnamed, plus the turn number.
- [ ] Clicking a row scrolls the conversation to that turn and visibly highlights it.
- [ ] Hovering a row reveals rename (native input box) and delete controls, and both update the view and the persisted store.
- [ ] When there are no bookmarks, the rail shows an empty-state message telling the user how to start.
- [ ] Renames and deletes are reflected in both the rail and the collapsed conversation bubble (label appears/updates/disappears accordingly).

## Blocked by

- Blocked by `issues/003-bookmark-turn-star-name-persistence.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 24
- User story 25
- User story 26
- User story 27
- User story 28
- User story 29
- User story 30
