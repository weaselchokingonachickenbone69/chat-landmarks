## Parent PRD

`prd/chat-landmarks-v5.md`

## What to build

Wire the Explain settings into the real Explain path (Slice 3), consuming the instruction builder from
`issues/042-explain-instruction-builder.md` and the settings page from `issues/043-settings-page-shell.md`.
When the host runs a single-turn or group Explain, it computes the instruction string from the current
settings + mode via the instruction builder and feeds it into context assembly, so the chosen sections and the
Length / Register / Focus dials shape the streamed explanation. Choices take effect on the next generate /
regenerate; already-saved explanations are not retroactively invalidated. The section toggles are shared across
single-turn and group; the group-only Turn-by-turn section applies only to group explanations. No new trust
boundary — still the same `vscode.lm` path.

See PRD → "Explain integration", "Dials vs. toggles", and story-set for stories 11-24.

## Acceptance criteria

- [ ] Disabling a section removes its heading from newly generated explanations; enabling restores it.
- [ ] The "Explain diagrams" section appears only when Copilot's answer contained a diagram.
- [ ] Each dial visibly changes the tone/length/emphasis of a freshly generated explanation.
- [ ] The Turn-by-turn section appears in group explanations when enabled and never in single-turn ones.
- [ ] Settings apply on the next generate/regenerate; previously saved explanations remain valid until regenerated.
- [ ] Group and single-turn Explain both honor the shared section/dial settings; still `vscode.lm`-only.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/042-explain-instruction-builder.md`
- Blocked by `issues/043-settings-page-shell.md`

## User stories addressed

- User stories 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24
