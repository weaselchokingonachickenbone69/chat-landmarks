# Discoverability & demo packaging

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Give the companion a discoverable "home" and produce the shareable artifact for the manager demo.
This slice adds the activity-bar icon (whose action runs the open-companion command), the status-bar
quick-launch button, the collapse-all / expand-all toolbar control, and confirms the pane can be
popped out to its own floating window. It then packages the extension into a single shareable file.

This is best done last so it packages a complete build. The underlying open-companion command already
exists from the walking skeleton; this slice adds the additional entry points and view chrome on top.

See the PRD sections "Implementation Decisions" (UI/interaction contracts — entry points),
"User Stories" (discoverability and demo), and "Further Notes" (Development & distribution).

## Acceptance criteria

- [ ] An activity-bar icon is present and its action opens the companion pane beside Copilot.
- [ ] A persistent status-bar button opens the companion with one click.
- [ ] The open-companion command is available from the command palette (and bindable to a shortcut).
- [ ] A collapse-all / expand-all control in the view toolbar toggles all turns at once.
- [ ] The companion pane can be popped out into its own floating window.
- [ ] The extension packages into a single shareable file suitable for handing to a manager to install and try.

## Blocked by

- Blocked by `issues/001-walking-skeleton-companion-beside-copilot.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 2
- User story 3
- User story 4
- User story 20
- User story 48
- User story 49
- User story 50
