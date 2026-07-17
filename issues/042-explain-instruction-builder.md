## Parent PRD

`prd/chat-landmarks-v5.md`

## What to build

The pure Explain instruction builder (Slice 1, part 2): `buildExplainInstructions(settings, mode)` where
`mode` is single-turn or group. It returns the instruction string that seeds the leading user message — the
mode-appropriate lead-in, the "one-sentence summary + these sections" skeleton listing ONLY the enabled
sections (with group-appropriate names like "Net code changes"), and dial lines derived from Length / Register
/ Focus. Group mode appends the Turn-by-turn instruction when enabled; single-turn mode omits the group-only
section regardless of its toggle. This replaces the two static instruction constants; the existing
context-assembly functions take the instruction text as an injected option defaulting to the current constants,
so behavior is unchanged until settings are wired in (issue 045). Section toggles affect the instruction text
only, not context assembly. Host-free and unit-tested.

See PRD → "Explain instruction builder (new deep module)", "Explain integration", and "Testing Decisions".

## Acceptance criteria

- [ ] Enabled sections appear in the instruction; disabled sections are absent; the one-sentence summary is always present.
- [ ] Each dial stop (Length / Register / Focus) injects its expected phrasing; changing a dial changes the text.
- [ ] Group mode includes the group-only Turn-by-turn section when enabled and uses group section naming; single-turn mode omits it even when its toggle is on.
- [ ] An all-defaults settings object reproduces the current default instruction shape for both modes (backward-compat guard).
- [ ] Context-assembly accepts injected instruction text and defaults to the existing constants (no behavior change without settings).
- [ ] Unit tests cover the above; `tsc --noEmit` and `vitest run` pass.

## Blocked by

- None - can start immediately.

## User stories addressed

- User stories 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24
