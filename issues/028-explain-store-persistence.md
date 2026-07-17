## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The **ExplainStore** — the deep, testable persistence module (mirroring the v1 Bookmark Store) plus its
wiring, so an explanation is **generated once and cached**, shows **instantly** on reopen/reload, and can be
**regenerated** on demand. Explanations live in a **separate local `explanations.json`** in global storage
(distinct from the shareable bookmarks file), keyed by **`sessionId + requestId`**, with **debounced
write-through**. Explanations are **local-only** (not auto-shared).

Interface (roughly): get / set / has / remove (regenerate), keyed by session + request id. Wiring: on
opening a turn's Explain section, a cached explanation renders immediately without a model call; a **↻
Regenerate** overwrites the cache and re-runs generation. Because completed turns are immutable, a cached
explanation never needs invalidation.

The stored schema should be shaped so it can later generalize from `{requestId → explanation}` to
`{requestId → messages[]}` (thread-ready seam) without migration pain.

See PRD → Implementation Decisions (Persistence; Thread-ready seam) and Testing Decisions (module 2).

## Acceptance criteria

- [ ] An explanation generated once is written to `explanations.json` in global storage, separate from `bookmarks.json`.
- [ ] Reopening the session (or reloading) shows a cached explanation instantly, with no model call.
- [ ] A "Regenerate" action overwrites the cached explanation and re-runs generation.
- [ ] Explanations are keyed by session id + request id and are local-only (never auto-shared).
- [ ] `ExplainStore` is covered by unit tests against a temp directory: set/get/has/remove and a write-then-reload round-trip, verified by observable end state.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/025-explain-walking-skeleton.md`

## User stories addressed

- User story 131
- User story 133
- User story 134
- User story 135
