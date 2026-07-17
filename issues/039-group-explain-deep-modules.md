## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

The pure deep modules behind group Explain (Slice 3 logic):

- **`buildExplainContext` range mode** — accept N ordered turns plus the range's net diffs, assemble a
  chronology-preserving context (members in order, each contributing prompt + answer prose + action counts,
  then the net code changes), and priority-fit to the token budget using the existing drop-lowest-first
  strategy. A **range instruction template** variant produces the same sectioned skeleton (one-sentence summary
  → What you were working on → What Copilot did → Net code changes → Commands run → Why) written to convey the
  ordered progression while summarizing the overall accomplishment. A single-turn range (size one) must equal
  the existing v3 result. A **map-reduce fallback interface** is defined for ranges too big to fit even after
  trimming (implementation may be deferred; concatenate + budget-fit is the default).
- **`fingerprintRange`** — combine the members' `fingerprintTurn` digests + ordered member ids into one stable
  digest for staleness.
- **`ExplainStore` range key** — generalize the store key from a single `requestId` to
  `sessionId + startRequestId + endRequestId`; a single-turn record is a range of size one; existing records
  remain valid without migration.

All host-free and unit-tested.

See PRD → "Extended modules", "Data model & storage (staleness)", and "Testing Decisions".

## Acceptance criteria

- [ ] Range-mode context includes members in order and the net diffs; over-budget drops lowest-priority content
      first while keeping the instruction + prompts.
- [ ] A range of size one produces the same context as the existing single-turn builder.
- [ ] The range instruction template yields the sectioned, chronology-aware skeleton.
- [ ] `fingerprintRange` is stable for identical members, changes when any member content changes, and changes
      when the member set/range changes; unaffected by member file drift.
- [ ] `ExplainStore` set/get/has/remove by range; single-turn range still round-trips; regenerate upserts;
      hydrate from persisted range records.
- [ ] Unit tests cover the above; `tsc --noEmit` and `vitest run` pass.

## Blocked by

- None - can start immediately.

## User stories addressed

- User stories 29, 30, 32, 33, 34
