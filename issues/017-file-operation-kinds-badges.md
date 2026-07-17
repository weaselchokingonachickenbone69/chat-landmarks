## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

Extend the code-changes feature beyond modified files to the full set of **file operations** with
git-standard badges and summarized bodies. A turn can create, delete, or rename/move files, not just edit
them. Each file row shows the appropriate badge and its body follows v1's "summarize, never dump raw" rule.

- **Created** → `＋ new file` badge; the diff body is all-additions, **summarized and collapsed** so a new
  500-line file does not explode the card. `before` is the empty string (create op has no baseline).
- **Deleted** → `－ deleted` badge; `after` is empty (delete op); body is all-removals on expand.
- **Renamed / moved** → `→ renamed A → B` label with the content diff if any. Rename detection is
  **best-effort** (no explicit rename op type in the data; may present as a delete + create pair — pair them
  when the evidence is clear, otherwise show them as separate delete/create).
- **Modified** → the normal unified diff from issue 016 (unchanged).

Extends the Code-Timeline Adapter (`kind` classification: created/deleted/renamed/modified) and the Unified
Diff Builder (all-additions for created, all-removals for deleted). See PRD → Implementation Decisions (Data
source & reconstruction: operation types; Interaction contracts: file row) and Out of Scope (rename is
best-effort).

## Acceptance criteria

- [ ] A turn that creates a file shows a `＋ new file` badge; the body is all-additions and collapsed/summarized by default (no auto-dump).
- [ ] A turn that deletes a file shows a `－ deleted` badge; the body is all-removals on expand.
- [ ] A renamed/moved file shows a `→ renamed A → B` label; when a clean rename pair cannot be determined, it degrades to separate delete/create rows without error.
- [ ] Modified files continue to render exactly as in issue 016.
- [ ] Adapter `kind` classification (created/deleted/modified) is covered by golden-fixture tests; diff-builder all-additions and all-removals cases are covered by unit tests.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`

## User stories addressed

- User story 78
- User story 91
- User story 92
- User story 93
