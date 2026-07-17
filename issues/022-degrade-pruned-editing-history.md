## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

The honest fallback for an **old turn whose editing-session data has been pruned** (the transcript still
shows it edited files, but `chatEditingSessions/<sessionId>/state.json` or its per-turn baseline is gone, so
a true before/after cannot be reconstructed). In that case the "Code changes" section still appears and
lists the file names the turn touched — sourced from the transcript's already-parsed `textEditGroup`
`filesChanged` (v1 already surfaces these on `Turn`) — but each file shows **"detailed diff unavailable —
editing history not retained for this turn"** instead of a diff body.

This keeps navigation useful, never looks broken, and never lies (consistent with v1's degrade posture,
decision #25). It is a rare/old-session path (the spike found current editing-session data present for
101/101 code-editing turns), so the investment is honesty and robustness, not a second diff renderer. See
PRD → Implementation Decisions (Code-Timeline Adapter graceful degrade) and User Stories 98–99.

## Acceptance criteria

- [ ] A turn whose editing-session data is missing/pruned but whose transcript shows file edits still renders a "Code changes" section listing those file names (from `Turn.filesChanged`).
- [ ] Each such file shows "detailed diff unavailable — editing history not retained" instead of a diff body, with no error and no empty/broken state.
- [ ] A turn with neither editing-session data nor transcript file edits shows no code-changes section (unchanged from issue 016).
- [ ] The adapter's graceful-degrade path (missing/malformed editing-session → empty reconstruction) is covered by a golden-fixture test.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`

## User stories addressed

- User story 98
- User story 99
