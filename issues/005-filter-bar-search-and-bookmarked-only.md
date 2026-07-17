# Filter bar — text search + "★ bookmarked only"

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Add an extensible filter bar above the conversation stack so a long session can be narrowed to what
matters. This slice adds the **Filter Engine** (a pure function over turns + the bookmark set) and
the filter bar UI.

Typing text narrows the stack to turns whose prompt, answer, or bookmark label matches, with matches
highlighted. A "★ bookmarked only" toggle narrows the stack to bookmarked turns. Facets compose with
AND semantics (e.g. bookmarked AND matching "auth"). The bar is built to accept more facets later,
but v1 ships text search plus the bookmarked-only toggle. Search works on any existing session,
including ones the user never bookmarked.

See the PRD sections "Implementation Decisions" (Filter Engine; UI/interaction contracts — Filter
bar) and "Testing Decisions" (Filter Engine).

## Acceptance criteria

- [ ] A filter bar sits above the conversation stack with a text input and a "★ bookmarked only" toggle.
- [ ] Typing text narrows the stack to turns whose prompt, answer, or bookmark label matches, and highlights the matched text.
- [ ] Enabling the bookmarked-only toggle narrows the stack to bookmarked turns.
- [ ] Text and bookmarked-only facets combine with AND semantics.
- [ ] Filtering works on a session with no bookmarks (text search alone still functions).
- [ ] Filter Engine unit tests cover text matches across prompt/answer/label, highlight ranges, the bookmarked-only facet, and AND-composition of facets.

## Blocked by

- Blocked by `issues/002-expand-turn-faithful-response-rendering.md`
- Blocked by `issues/003-bookmark-turn-star-name-persistence.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 31
- User story 32
- User story 33
- User story 34
- User story 35
