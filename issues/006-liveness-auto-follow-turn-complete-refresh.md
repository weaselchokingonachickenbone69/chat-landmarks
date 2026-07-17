# Liveness — auto-follow + turn-complete refresh

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Make the companion stay in sync with the live Copilot session as the user keeps chatting. This slice
adds the file-watcher wrapper around the current session's transcript (debounced ~200ms), re-reads on
change, and reconciles the view **by stable turn id** so the update is smooth and never destroys the
user's place.

When a new prompt is sent in Copilot, a new collapsed bubble appears at the bottom of the stack. If
the user is at/near the bottom, it stays in view; if they are scrolled up (reading or bookmarking),
the view does not yank them, and a subtle "new turn ↓" affordance signals that new content arrived.
Reconciliation preserves each turn's expanded/collapsed state, the scroll position, and any
in-progress bookmark naming.

See the PRD sections "Implementation Decisions" (Session Locator — file-watcher wrapper;
UI/interaction contracts — Liveness) and "Further Notes" (spike validation: full re-read is fast
enough for v1).

## Acceptance criteria

- [ ] The companion watches the current session's transcript and re-reads on change, debounced (~200ms) against rapid writes.
- [ ] Sending a new prompt in Copilot causes a new collapsed bubble to appear at the bottom of the stack without a full-view flicker.
- [ ] Updates reconcile by stable turn id and preserve each turn's expanded/collapsed state, the scroll position, and in-progress bookmark naming.
- [ ] When the user is scrolled up, the view is not auto-scrolled; a subtle "new turn ↓" affordance appears instead.
- [ ] When the user is at/near the bottom, the newly arrived turn is kept in view.

## Blocked by

- Blocked by `issues/002-expand-turn-faithful-response-rendering.md`
- Blocked by `issues/003-bookmark-turn-star-name-persistence.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 36
- User story 37
- User story 38
- User story 39
- User story 40
