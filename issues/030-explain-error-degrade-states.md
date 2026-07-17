## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The **calm, inline error and degrade states** for Explain, mapped from the typed `LanguageModelError` so
every failure stays inside the turn's Explain section and never disrupts the rest of the view (consistent
with v1/v2 decision #25). All messages render inline; none are VS Code notifications/toasts.

Mapping:
- **No model / consent declined** → "Language model unavailable — Explain needs Copilot access" (a hint; no
  Retry — not a transient failure). (This refines the walking skeleton's basic degrade.)
- **Quota / rate-limited / busy** → "Copilot's language model is busy right now — try again in a moment." (+
  Retry)
- **Blocked by the model's safety filter** → "The model declined to explain this turn." (no Retry)
- **Generic / network / unexpected** → "Couldn't generate an explanation." (+ Retry)
- **User-stopped** → keep partial text with a "stopped" note (delivered in issue 029; listed here for
  completeness of the state set).

Read-only posture is preserved throughout: a failure never corrupts anything and leaves the turn otherwise
untouched.

See PRD → Implementation Decisions (Error handling) and User Stories 143–147, 150.

## Acceptance criteria

- [ ] Each `LanguageModelError` category renders its distinct calm inline message inside the Explain section.
- [ ] Retryable failures (busy, generic/network) offer a Retry that re-runs generation; non-retryable ones (unavailable, blocked) do not.
- [ ] No Explain failure surfaces as a VS Code notification/toast or a thrown error or an empty dead box.
- [ ] A failure leaves the rest of the turn and the companion view intact and read-only.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/025-explain-walking-skeleton.md`

## User stories addressed

- User story 143
- User story 144
- User story 145
- User story 146
- User story 147
- User story 150
