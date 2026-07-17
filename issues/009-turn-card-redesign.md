# Turn-card redesign — dissolve the gutter, clean collapsed card

## Parent PRD

`prd/chat-landmarks-v1.md` (see the "v1 UI Refinements" milestone)

## What to build

Remove the fixed left gutter from every turn and fold its contents into the card itself, so the prompt
gets the full width. A collapsed card becomes just the prompt text plus a star in the top-right corner
(hover-revealed when not bookmarked, persistent when bookmarked). The turn number appears only on hover.
All cold metadata (timestamp, model/mode, files touched) disappears from the collapsed view and instead
appears in a subtle detail line when the turn is expanded. The edit-count marker is removed from v1.

Clicking the star toggles the bookmark without also expanding the card; clicking elsewhere on the card
toggles expansion.

See the PRD "v1 UI Refinements" → Implementation Decisions (turn-card anatomy; expanded detail line;
interaction integrity).

## Acceptance criteria

- [ ] The left gutter is gone; the prompt uses the full card width.
- [ ] A collapsed card shows only the prompt and (when bookmarked) the label, with a star in the top-right.
- [ ] The star is hover-revealed when the turn is not bookmarked and persistent when it is.
- [ ] The turn number is shown only on hover.
- [ ] Timestamp, model/mode, and files-touched appear only in the expanded view's detail line, never on a collapsed card.
- [ ] The `✎` edit-count marker no longer appears (deferred to the code-changes stage).
- [ ] Clicking the star toggles the bookmark and does not expand/collapse the card; clicking elsewhere toggles expansion.
- [ ] Verified in the Extension Development Host on a real session at both normal and narrow widths.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 60
- User story 61
- User story 62
- User story 63
