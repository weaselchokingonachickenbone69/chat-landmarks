## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

Make the companion aware that a turn's change may not have survived. For the **currently-expanded** turn's
files, detect whether the file's on-disk content still matches the turn's reconstructed `after`, and:

- Show a subtle **"changed since"** marker on a file whose disk content differs from its `after`.
- Show **"no longer present"** when the file has since been deleted or moved.
- Offer a per-file **"compare to current file (Now)"** toggle that renders an `after → Now` unified diff on
  demand (V2-2's on-demand "Now"), so the "changed since" marker is actionable.

Drift is computed **lazily, only for the expanded turn's files** (read the current file, compare to
`after`), so large sessions stay fast. Introduces the pure **Drift Detector**
(`detectDrift(afterText, currentDiskText | null) → 'same' | 'changed' | 'missing'`); disk reads and the
compare-to-Now diff reuse the Unified Diff Builder and controller glue. See PRD → Implementation Decisions
(Modules: Drift Detector; Interaction contracts: Drift) and Testing Decisions (module 5).

## Acceptance criteria

- [ ] A file whose current on-disk content differs from the turn's `after` shows a subtle "changed since" marker.
- [ ] A file that no longer exists on disk shows "no longer present."
- [ ] A file whose disk content still matches `after` shows no drift marker.
- [ ] A per-file "compare to current file (Now)" toggle renders an after→Now unified diff on demand.
- [ ] Drift is computed only for the currently-expanded turn's files (not eagerly across the session).
- [ ] `detectDrift` is covered by unit tests (same / changed / missing).
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`

## User stories addressed

- User story 86
- User story 87
- User story 95
- User story 96
- User story 97
