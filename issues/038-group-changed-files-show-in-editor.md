## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The group's aggregate code-changes surface in the focus view (Slice 3), consuming
`issues/037-net-range-changes.md` and the focus view from `issues/036-group-focus-view-shell.md`. In the group
header, add a **net changed-files panel** (the union of files the range touched, each openable as a full
before-first → after-last diff) and a **"show in editor"** action that reflects those net changes onto the
user's open files — reusing the v2 code-changes UI (file pills, diff cards, drift) and the v2 editor
decoration / native diff machinery, but fed by the net result instead of a single turn. Per-turn detail
remains available by expanding the member turn cards below.

See PRD → "Group code changes & show-in-editor" and "Explicitly reused".

## Acceptance criteria

- [ ] The group header shows the net set of files changed across the range, with per-file add/del stats.
- [ ] Opening a net file entry shows a full before-first → after-last diff.
- [ ] "Show in editor" reflects the net changes onto open files (native decorations), like a single turn's.
- [ ] Drift ("changed since") is computed against the range's net after-state.
- [ ] Expanding a member turn still shows that turn's own per-turn changes.
- [ ] Binary/oversized/unavailable files degrade gracefully in the net view.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/036-group-focus-view-shell.md`
- Blocked by `issues/037-net-range-changes.md`

## User stories addressed

- User stories 36, 37, 38, 39, 40, 41
