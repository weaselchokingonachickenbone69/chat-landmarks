# Bookmark a turn — one-click star, optional name, persistence

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Let a reader bookmark any turn with one click, optionally label it in their own words, and have
that bookmark persist across restarts and workspaces. This slice adds the **Bookmark Store** — an
in-memory model with debounced write-through to a single global JSON file — and wires the star
control and the naming flow into the view.

Clicking the star opens the native VS Code input box asking for an optional name (type + Enter to
name, Esc/empty to save unnamed). A bookmarked turn shows a persistent star, and its custom label
renders in bold directly above the truncated prompt in the collapsed bubble (unnamed bookmarks fall
back to the prompt snippet). Bookmarks are keyed by session + turn range so they never drift as the
session grows.

See the PRD sections "Implementation Decisions" (Bookmark Store; Persistence contract;
UI/interaction contracts — Bookmark creation) and "Testing Decisions" (Bookmark Store).

## Acceptance criteria

- [ ] Clicking the star on a turn bookmarks it immediately and opens the native input box for an optional name.
- [ ] Typing a name and confirming saves a named bookmark; pressing Esc or confirming empty saves an unnamed bookmark.
- [ ] A bookmarked turn shows a persistent star; a named bookmark shows its label in bold above the truncated prompt in the collapsed bubble.
- [ ] Bookmarks persist to a single global JSON file and survive an editor restart (write-then-reload yields the same bookmarks).
- [ ] Bookmarks are keyed by `{sessionId, startRequestId, endRequestId}` (single-turn ⇒ start == end) and remain anchored to the correct turn as the session grows.
- [ ] Bookmark Store unit tests cover add / list / rename / remove, correct keying, and a persistence round-trip.

## Blocked by

- Blocked by `issues/001-walking-skeleton-companion-beside-copilot.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 12
- User story 13
- User story 21
- User story 22
- User story 23
- User story 46
- User story 47
