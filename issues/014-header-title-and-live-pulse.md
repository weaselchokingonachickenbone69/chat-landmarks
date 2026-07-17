# Header session title + Live pulse

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Replace the jargon "mirroring current session" in the header with something meaningful: the session's real
title and its turn count, plus a small "live" indicator that pulses when a new turn arrives. This requires
the transcript parser to surface the session's stored custom title in the internal model, so the header
can display it.

See the PRD "v1 UI Refinements" → Implementation Decisions (header content) and Testing Decisions
(parser surfaces the session title).

## Acceptance criteria

- [ ] The transcript parser surfaces the session title from the transcript's stored custom title.
- [ ] A unit test (golden-fixture style) covers the parser: a snapshot with a stored title yields that title; a snapshot without one yields an empty title.
- [ ] The header shows the session's title and turn count instead of the word "mirroring."
- [ ] A small "live" indicator pulses when a new turn is detected, without the view jumping.
- [ ] When the session has no title, the header degrades gracefully (e.g. shows just the turn count).
- [ ] The existing deep-module tests remain green.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 70
- User story 71
