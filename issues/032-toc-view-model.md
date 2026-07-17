## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The pure view-model behind the new Table-of-Contents pane (Slice 1). A host-free function that takes a
`Session` plus the session's bookmarks and produces the data the ToC renders: the **"Saved" zone entries**
(each group/bookmark with its label, range, member count, and changed-file count) and the **all-turns rows**
(id, 1-based number, prompt snippet, and flags for bookmarked / group-membership / changed-code). This is the
logic layer only — no DOM, no `vscode` — extending the existing `viewModel` layer rather than a parallel one.

See PRD → "New pure/deep modules" (ToC view-model) and "Testing Decisions".

## Acceptance criteria

- [ ] A pure function maps `Session` + bookmarks → a ToC model with a "Saved" list and an all-turns list.
- [ ] Saved entries expose: label (name, or default "Turns X–Y" for unnamed), range (start/end ids), member
      count, and changed-file count when available.
- [ ] All-turns rows expose: id, 1-based number, prompt snippet, and bookmarked / in-a-group / changed-code flags.
- [ ] A single-turn bookmark and a multi-turn group are both represented correctly in the Saved list.
- [ ] Overlapping groups are both represented (no disjointness assumption).
- [ ] Unit tests cover: mixed single + group entries, default labels, membership flags, empty session.
- [ ] `tsc --noEmit` and `vitest run` pass.

## Blocked by

- None - can start immediately.

## User stories addressed

- User stories 1, 2, 3, 4, 5, 10, 11
