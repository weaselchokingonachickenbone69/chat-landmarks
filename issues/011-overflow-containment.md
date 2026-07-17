# Overflow containment — text never leaks its box

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Guarantee that text never spills outside its container anywhere in the companion — not in the rail rows,
the prompt, the label, or the answer — at any width. The usual causes are flex children that refuse to
shrink and long unbroken tokens (URLs, file paths). Give every flexible text container a zero minimum
width so it can shrink, wrap or break long words, and let code blocks scroll horizontally rather than
overflow.

See the PRD "v1 UI Refinements" → Implementation Decisions (overflow containment).

## Acceptance criteria

- [ ] Rail rows ellipsize or wrap and never push past the rail width, even with long unbroken text.
- [ ] The prompt and label wrap/break and never overflow the card at any width.
- [ ] Answer content (including long tokens and inline code) stays within the card; code blocks scroll horizontally instead of leaking.
- [ ] No horizontal overflow or overlapping content appears when the pane is dragged very narrow.
- [ ] Verified at multiple widths in the Extension Development Host on a real session.

## Blocked by

- Blocked by `issues/009-turn-card-redesign.md`

## User stories addressed

- User story 66
- User story 67
