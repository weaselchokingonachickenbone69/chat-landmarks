## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The pure range/group model that grouping is built on (Slice 2), plus the range generalization of
`BookmarkStore`. Three pure concerns and one store extension:

- **`rangeSelect`** — given an ordered turn-id list, a selection anchor, and a shift-target, return the
  contiguous selected id range (regardless of whether the target is before or after the anchor).
- **`turnGroups` / `groupRange`** — resolve member ids for a `[startId, endId]` range over the ordered turn
  list, compute a default label "Turns X–Y" (1-based positions), detect whether two ranges overlap, and report
  which saved spans contain a given turn id.
- **`BookmarkStore` range generalization** — add/get/remove/rename a bookmark identified by
  `sessionId + startRequestId + endRequestId`; permit overlap (no disjointness constraint); keep single-turn
  `add` backward-compatible; add membership/"containing" queries.

All host-free and unit-tested. No UI in this slice.

See PRD → "Data model & storage" and "New pure/deep modules".

## Acceptance criteria

- [ ] `rangeSelect` returns the correct contiguous range for target-after-anchor, target-before-anchor, and
      single selection; guards out-of-list ids.
- [ ] `groupRange` resolves member ids for a range and produces the "Turns X–Y" default label.
- [ ] Overlap detection is correct for overlapping, adjacent, disjoint, and nested ranges; membership queries
      return all spans containing a turn.
- [ ] `BookmarkStore` supports add/get/remove/rename by range; two overlapping spans coexist; single-turn add is
      unchanged; hydrate/round-trip works.
- [ ] Unit tests cover all of the above; `tsc --noEmit` and `vitest run` pass.

## Blocked by

- None - can start immediately.

## User stories addressed

- User stories 12, 15, 16, 17, 18, 19, 20, 21
