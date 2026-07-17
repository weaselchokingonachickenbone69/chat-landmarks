## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The Explain **control set** around generation: **Stop** while streaming, **Copy** after completion, and
**disabling Explain on a still-in-progress turn**. (Regenerate is delivered with the store in issue 028.)

- **Stop** — while streaming, the control becomes Stop and cancels via the API `CancellationToken`; stopping
  **keeps the partial text** already produced, with a "stopped" note (partial value isn't discarded).
- **Copy** — after completion, a footer action copies the explanation text to the clipboard (for pasting
  into a PR description or sharing).
- **Disable on in-progress turn** — the one turn Copilot is currently writing cannot be explained; the
  Explain control is disabled with a "wait for this turn to finish" tooltip. Turn-completion is detected the
  same way v1/v2 already determine it.

See PRD → Implementation Decisions (Streaming and controls) and User Stories 129, 130, 132, 136.

## Acceptance criteria

- [ ] While an explanation streams, the control shows Stop; clicking it cancels generation via the cancellation token.
- [ ] A stopped explanation keeps the text produced so far and shows a "stopped" note (not discarded, not an error).
- [ ] After completion, a Copy action places the explanation text on the clipboard.
- [ ] On a turn still being written by Copilot, the Explain control is disabled with an explanatory tooltip.
- [ ] Every completed turn (including old ones) remains explainable.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/025-explain-walking-skeleton.md`

## User stories addressed

- User story 129
- User story 130
- User story 132
- User story 136
