# Walking skeleton — companion opens beside Copilot, shows the current session's prompt stack

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

The foundational tracer bullet: a thin but complete end-to-end path from Copilot's on-disk
transcript to a rendered view beside the Copilot Chat panel. Scaffold the extension project, and
on a command, open our own read-only webview pane `Beside` Copilot that shows the **current
workspace session** as a stack of collapsed "cloud box" prompt bubbles.

This slice stands up every layer in its simplest form: the **Session Locator** (pick the current
session's transcript by most-recently-modified heuristic), the **Transcript Parser** (replay the
append-log into our stable internal `Turn[]` model — prompts only for this slice), and the
**Webview UI** (render the collapsed stack, styled to feel native). Entry for this slice is a single
command (palette/keybinding); richer entry points and packaging come later (see
`issues/008-discoverability-and-demo-packaging.md`).

See the PRD sections "Solution", "Implementation Decisions" (Data source and reading; Internal
model; Transcript Parser; Session Locator; Webview UI; UI/interaction contracts), and "Further
Notes" (spike validation).

## Acceptance criteria

- [ ] Running the command opens our webview pane beside the Copilot Chat panel (read-only; never writes to Copilot data).
- [ ] The pane auto-selects the current workspace's Copilot session via the Session Locator's most-recently-modified heuristic (no manual picker).
- [ ] The Transcript Parser replays the append-log (snapshot + set/append-at-index operations) into an internal `Turn[]` with stable per-turn ids, tolerating a truncated final line.
- [ ] The conversation renders as a vertical stack of collapsed bubbles, each showing the prompt truncated with a trailing `…` on overflow, plus a turn number.
- [ ] A star affordance is present on each turn (non-functional wiring is acceptable in this slice; full behavior lands in issue 003).
- [ ] Collapsed bubbles never show any response content.
- [ ] The companion never opens or modifies any file in the editor.
- [ ] Golden-fixture tests cover the Transcript Parser's prompt reconstruction across at least: a tiny session, a multi-turn session, and a truncated-final-line session.
- [ ] A unit test covers the Session Locator's "pick current" heuristic (including ties, empty list, single entry).

## Blocked by

None - can start immediately.

## User stories addressed

Reference by number from the parent PRD:

- User story 1
- User story 4
- User story 5
- User story 6
- User story 7
- User story 8
- User story 9
- User story 10
- User story 12
- User story 44
- User story 45
- User story 51
- User story 52
