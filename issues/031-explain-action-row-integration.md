## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The final **placement + polish** pass (HITL live review), integrating Explain into a consistent **top action
row** on every expanded card and confirming the collapsed table-of-contents stays untouched.

- A consistent **top action row** on every expanded card holds the **Explain** control, with the
  code-changes controls sharing that one toolbar. Explain appears on **all** turns; the code-changes block
  only on code-changing turns.
- The Explain **output renders at the top** of the card (orientation before the raw answer), above the
  code-changes block and the answer.
- **Collapsed-card purity check:** generating explanations must not change how the session scans — collapsed
  cards continue to show the user's raw prompt only (v1 decision #36 upheld); the one-sentence summary stays
  inline-only.
- Visual/theming polish so the action row, streaming shimmer, and inline section read as native in both dark
  and light themes and at narrow pane widths (consistent with v1/v2 responsive density).

This is the capstone; it depends on the button/stream (025), persistence/Regenerate (028), and the controls
(029) already existing. See PRD → Implementation Decisions (Output surface and placement) and User Stories
118–120, 149.

## Acceptance criteria

- [ ] Every expanded card shows one consistent top action row containing Explain (and the code-changes controls when the turn changed code).
- [ ] The Explain output renders at the top of the card, above the code-changes block and the answer.
- [ ] Collapsed cards are unchanged (raw prompt only); the one-sentence summary never leaks onto them.
- [ ] The action row, shimmer, and inline section look native in dark and light themes and remain usable at narrow widths — verified by eye in the Extension Development Host. (HITL)
- [ ] All existing tests remain green (this is a presentation/integration pass; no deep-module logic changes).

## Blocked by

- Blocked by `issues/025-explain-walking-skeleton.md`
- Blocked by `issues/028-explain-store-persistence.md`
- Blocked by `issues/029-explain-controls-stop-copy.md`

## User stories addressed

- User story 118
- User story 119
- User story 120
- User story 149
