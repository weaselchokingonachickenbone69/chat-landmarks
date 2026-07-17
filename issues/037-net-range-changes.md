## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The pure net-changes-over-a-range module (Slice 3 logic): **`aggregateRangeChanges`**. Given the ordered
members' per-turn `FileChange[]` (each with `before`/`after`/`kind`/`path`/`basename`), produce the **union of
files** touched anywhere in the range, each collapsed to a single **net** change whose `before` is the
`before` of the first member that touched the file and whose `after` is the `after` of the last member that
touched it. The net `kind` must be correct across within-range histories: created-then-modified = created;
created-then-deleted = (no net change / omitted); modified-then-deleted = deleted; deleted-then-recreated =
modified (or created, per the before/after states); a file touched once passes through unchanged. Host-free
and unit-tested. It is the group analogue of a single turn's `changesFor` and feeds both the group
changed-files panel and group show-in-editor in `issues/038`.

See PRD → "New pure/deep modules (aggregateRangeChanges)" and "Testing Decisions".

## Acceptance criteria

- [ ] Union of files across the range, each with `before` = first-touch before, `after` = last-touch after.
- [ ] A file changed in only one member passes through with that member's before/after.
- [ ] created-then-deleted within the range yields no net entry; modified-then-deleted yields a deleted entry.
- [ ] deleted-then-recreated yields the correct net kind based on before/after content.
- [ ] Order independence of input members is not assumed — members are processed in range order.
- [ ] Empty range yields no entries.
- [ ] Unit tests cover each net-kind scenario; `tsc --noEmit` and `vitest run` pass.

## Blocked by

- None - can start immediately.

## User stories addressed

- User stories 36, 37, 41
