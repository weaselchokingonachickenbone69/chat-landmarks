# Robustness — empty / mid-write / unknown-format degrade states

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Make the companion behave gracefully on every non-happy path, so it never looks broken and always
reassures the user their data is safe. This slice adds the friendly empty/error/degrade states that
sit on top of the existing read path.

Covered states: no Copilot session for this workspace yet (invite to start chatting); a transient
mid-write read (a subtle "syncing…" rather than an error, tolerating a half-written last line); a
newer/unknown format version (a calm "showing what we can" banner plus a best-effort render); and an
unreadable/parse failure (a clear message that the format may have changed, reassuring that the data
is safe and the view is read-only). All schema knowledge stays isolated in the adapter so these
degrade paths are driven by version detection, not scattered checks.

See the PRD sections "Implementation Decisions" (Data source and reading — read-only adapter;
Privacy contract) and "Further Notes" (Risk posture: detect and degrade).

## Acceptance criteria

- [ ] When no session exists for the workspace, the pane shows a friendly empty state inviting the user to start chatting.
- [ ] A transient mid-write read shows a subtle "syncing…" indicator rather than an error, and recovers on the next settled read.
- [ ] An unrecognized/newer format version shows a calm "showing what we can" banner and still renders best-effort (e.g. prompts) where possible.
- [ ] An unreadable/parse failure shows a clear message that the format may have changed, explicitly reassuring the user the data is safe and the view is read-only.
- [ ] Version detection and degrade decisions are driven from the adapter, not ad-hoc throughout the UI.

## Blocked by

- Blocked by `issues/001-walking-skeleton-companion-beside-copilot.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 41
- User story 42
- User story 43
- User story 44
- User story 45
