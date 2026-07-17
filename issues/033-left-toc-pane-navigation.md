## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The left-docked Table-of-Contents pane and its navigation (Slice 1), consuming the ToC view-model from
`issues/032-toc-view-model.md`. This **replaces today's right-docked bookmarks rail** with a single unified
left navigation surface that lists every turn in order, highlights bookmarks/groups, supports a "bookmarks
only" filter, syncs with the session search filter, and jumps the main conversation to a turn on click. It
defaults to open on first run, persists open/closed + width, docks side-by-side when there's room, and
overlays the conversation when the panel is too narrow — reusing the existing rail layout machinery
(`applyLayout`, `sideBySideFits`, `overlay`, splitter, ui-prefs). No grouping yet.

See PRD → "Webview & host glue (Left ToC pane)" and Story-set "Navigation & the ToC pane".

## Acceptance criteria

- [ ] A left-docked pane lists all turns in order; the old right bookmarks rail is removed.
- [ ] Clicking a ToC row jumps to and highlights that turn in the main conversation.
- [ ] Bookmarks/groups are visually distinguished in the list; a "bookmarks only" filter hides the turn list.
- [ ] The ToC respects the session search filter (shows what's matched).
- [ ] The pane defaults to OPEN on first run and persists its open/closed state and width.
- [ ] Side-by-side when wide; overlays the conversation when the panel is too narrow; resizable via the splitter.
- [ ] New turns appear in the ToC as the session grows.
- [ ] Existing single-turn bookmark rename/delete/jump actions still work from the ToC rows.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/032-toc-view-model.md`

## User stories addressed

- User stories 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 43, 44
