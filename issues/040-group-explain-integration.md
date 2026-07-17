## Parent PRD

`prd/chat-landmarks-v4.md`

## What to build

Group Explain end-to-end in the focus view (Slice 3), consuming `issues/039-group-explain-deep-modules.md` for
context/staleness/persistence and `issues/037-net-range-changes.md` for the net diffs fed into the context. The
group header gains an **Explain** action that streams a chronology-aware summary of the whole stretch through
`vscode.lm` — the same path, UI, and controls as single-turn Explain (shimmer → streaming sweep → enriched
markdown; **Stop / Regenerate / Copy**; calm inline errors + Retry). The explanation is **persisted keyed by
range** and reappears instantly on reopen; it is marked **"out of date"** when any member turn changed or the
range changed (via `fingerprintRange`). Host message wiring for group Explain mirrors the single-turn handlers,
keyed by range, including cancellation and in-progress handling.

See PRD → "Group Explain", "Extended modules", and "Consistency & safety".

## Acceptance criteria

- [ ] An Explain action on the group streams a sectioned, chronology-aware summary of the range.
- [ ] Streaming, Stop (keeps partial), Regenerate, and Copy behave exactly like single-turn Explain.
- [ ] The explanation persists keyed by range and reappears instantly (no re-generation) on reopen.
- [ ] The explanation shows "out of date" when a member turn changed or the range changed; Regenerate refreshes.
- [ ] A large range fits the budget gracefully (concatenate + budget-fit; no hard failure).
- [ ] Errors surface as calm inline states with Retry, mapped like single-turn Explain.
- [ ] Group Explain uses only the `vscode.lm` path — no new trust boundary.
- [ ] Verified live in the Extension Development Host (buildTag bumped); `tsc`/`vitest`/build/package green.

## Blocked by

- Blocked by `issues/038-group-changed-files-show-in-editor.md`
- Blocked by `issues/039-group-explain-deep-modules.md`

## User stories addressed

- User stories 28, 29, 30, 31, 32, 33, 34, 35, 42
