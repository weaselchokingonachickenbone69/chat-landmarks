## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The grouping interaction and the ToC "Saved" zone (Slice 2), consuming the range/group model from
`issues/034-range-group-model.md` and the ToC pane from `issues/033-left-toc-pane-navigation.md`. In the ToC
all-turns list, single-click still jumps; **shift-click extends a contiguous selection**; once ≥2 turns are
selected a contextual **"Group these N turns"** action appears. Creating a group opens the existing
bookmark-name input (optional name), writes a multi-turn bookmark, and shows it in the **"Saved" zone** at the
top of the ToC. Groups persist across reloads. Overlapping groups can be created. Ungroup = delete the
bookmark (turns untouched); rename reuses the existing flow.

See PRD → "Webview & host glue (Grouping interaction)" and Story-set "Creating & managing groups".

## Acceptance criteria

- [ ] Shift-clicking a first and last row selects the contiguous range and highlights it.
- [ ] A "Group these N turns" action appears for a selection of ≥2 and creates a group on confirm.
- [ ] Creating a group optionally accepts a name; unnamed groups show "Turns X–Y".
- [ ] The group appears in the ToC "Saved" zone and persists across a reload.
- [ ] Overlapping groups can be created and both appear.
- [ ] Ungroup/delete removes the group without altering the turns; rename updates the label.
- [ ] Single-turn starring still works alongside groups.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/033-left-toc-pane-navigation.md`
- Blocked by `issues/034-range-group-model.md`

## User stories addressed

- User stories 12, 13, 14, 15, 16, 17, 18, 19, 20, 21
