## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

Return a code-change signal to the **collapsed** card so the table of contents shows, at a glance, which
turns actually touched code. On every collapsed card whose turn changed ≥1 file, render a **subtle ✎ glyph
(no number)** in the existing top-right star cluster. It is a spotting aid only — it does not change click
behavior and does not reflow the prompt text. This honors v1's minimal-card rule (decision #36: no cold
numbers on collapsed cards) by using a glyph rather than a count.

This slice reuses the Code-Timeline Adapter's **cheap eager summary** (`changedRequestIds`) built in issue
016 — no per-turn reconstruction is needed to decide whether the glyph shows. See PRD → Implementation
Decisions (Modules: Code-Timeline Adapter cheap summary; Interaction contracts: collapsed card).

## Acceptance criteria

- [ ] Collapsed cards for turns that changed ≥1 file show a subtle, number-less ✎ glyph in the star cluster.
- [ ] Turns that changed no files show no glyph.
- [ ] The glyph does not shift or overlap the prompt text and matches the muted/theme styling of the star cluster.
- [ ] The glyph is driven by the adapter's cheap summary (no per-turn diff reconstruction to render the TOC).
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`

## User stories addressed

- User story 88
- User story 89
- User story 90
