## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The group focus view shell (Slice 3). Clicking a group in the ToC "Saved" zone opens a **focus view** that
scopes the main pane to that group: a **group super-card header** at the top (name + placeholders for the
aggregate actions, wired in later slices) followed by the group's **member turns** rendered as normal,
fully-interactive turn cards, plus a **close / back-to-full-conversation** control. Only one focus view is
open at a time. This slice establishes the mode and layout by reusing the existing turn-stack rendering + the
filter mechanism to restrict the stack to member ids; the aggregate features (net changes, Explain) arrive in
`issues/038` and `issues/040`.

See PRD → "Solution (Opening a group is a focus view)", "Further Notes (why overlap forced the pivot)", and
Story-set "The group focus view".

## Acceptance criteria

- [ ] Clicking a group opens a focus view scoped to its member turns, with a header showing the group name.
- [ ] Member turns render as normal turn cards and keep all their own features (Explain, changed-files,
      expand/collapse).
- [ ] A clear close/back control returns to the full conversation.
- [ ] Only one group focus view is open at a time; opening another replaces it.
- [ ] The main conversation stack itself never collapses (focus view is a scoped mode, not an inline collapse).
- [ ] Opening/closing the focus view is smooth and does not disturb main-stack scroll state on return.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/035-grouping-interaction-saved-zone.md`

## User stories addressed

- User stories 22, 23, 24, 25, 26, 27
