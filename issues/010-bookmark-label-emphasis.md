# Bookmark label emphasis

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Make a bookmark's label read clearly as the user's own note rather than blending into the prompt. The
label renders in an accent color matched to the "bookmarked" star color, prefixed with a star icon, and
kept bold. A bookmarked card also carries a subtle accent on its border so marked turns are spottable even
while collapsed. The star, the label, and the card border accent should read as one visual family.

See the PRD "v1 UI Refinements" → Implementation Decisions (bookmark label emphasis).

## Acceptance criteria

- [ ] A bookmarked turn's label uses an accent color that matches the bookmarked star color.
- [ ] The label is prefixed with a star icon and remains bold.
- [ ] A bookmarked card shows a subtle accent on its border, visible while collapsed.
- [ ] An unnamed bookmark still shows the star and border accent without a label line.
- [ ] The label accent respects the active VS Code theme (uses theme variables).

## Blocked by

- Blocked by `issues/009-turn-card-redesign.md`

## User stories addressed

- User story 64
- User story 65
