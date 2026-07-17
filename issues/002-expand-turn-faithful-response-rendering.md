# Expand a turn — faithful response rendering

## Parent PRD

`prd/chat-landmarks-v1.md`

## What to build

Make each turn expandable so a reader can open it to see the full prompt and Copilot's full
response, rendered faithfully. This slice adds the **Response-Part Mapper** (turning Copilot's raw
response parts into an ordered list of render segments and chips) and the expand/collapse
interaction in the Webview UI.

The expanded answer renders real markdown with syntax-highlighted code, themed via VS Code's own
theme variables so it matches the active theme. The agent's actions appear as compact chips inline
in the order they happened (read → edit → run); the model's reasoning is hidden behind a "show
reasoning" toggle; and large/noisy output is summarized into chips rather than dumped raw. This
slice also surfaces the `✎ N` files-changed marker on the collapsed bubble, derived from the mapper.

See the PRD sections "Implementation Decisions" (Response-Part Mapper; UI/interaction contracts —
Expanded turn) and "Testing Decisions" (Response-Part Mapper). Note PRD decision context: faithful
rendering is intended to be reviewed and tuned once running.

## Acceptance criteria

- [ ] A disclosure arrow/chevron on each bubble expands it to reveal the full prompt and full response; collapsing returns to prompt-only.
- [ ] The response renders as markdown with syntax-highlighted code blocks and inline code.
- [ ] Rendering uses VS Code theme variables so it visually matches the user's current theme with no configuration.
- [ ] Action chips appear inline at the position each action occurred, preserving real order.
- [ ] Model reasoning ("thinking") is hidden by default and revealed by a per-turn toggle.
- [ ] Large tool outputs / noise are summarized into chips rather than rendered raw.
- [ ] Collapsed bubbles show a `✎ N` marker when the turn changed code.
- [ ] Response-Part Mapper unit tests cover every known part-kind: prose vs code segmentation, chip ordering, reasoning marked hidden, noise suppressed, and code-edit / inline-reference metadata surfaced.

## Blocked by

- Blocked by `issues/001-walking-skeleton-companion-beside-copilot.md`

## User stories addressed

Reference by number from the parent PRD:

- User story 11
- User story 14
- User story 15
- User story 16
- User story 17
- User story 18
- User story 19
