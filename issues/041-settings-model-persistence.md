## Parent PRD

`prd/chat-landmarks-v5.md`

## What to build

The pure settings model and its persistence (Slice 1, part 1): a `Settings` type, `DEFAULT_SETTINGS`, and a
tolerant load / save pair stored in a new global `settings.json`, mirroring the existing UI-prefs file module.
Load must never throw: a missing or corrupt file yields full defaults, a partial file fills only the present
valid fields and defaults the rest, and invalid enum/boolean values fall back to their defaults. Save writes
the JSON (creating the directory if needed). Host-free and unit-tested; no UI in this slice.

See PRD → "Persistence & scope", "Settings model (new deep module)", and "Testing Decisions".

## Acceptance criteria

- [ ] `Settings` type + `DEFAULT_SETTINGS` cover: confirm-before-delete, double-click-to-rename,
      contents-pane-startup, the seven explain-section booleans, the three explain-style dials, accent intensity.
- [ ] Loading a missing/unreadable file returns full defaults.
- [ ] Loading a partial file keeps present valid fields and defaults the rest; unknown fields are ignored.
- [ ] Invalid enum/boolean values fall back to their per-field defaults.
- [ ] Save-then-load round-trips all values.
- [ ] Unit tests cover the above; `tsc --noEmit` and `vitest run` pass.

## Blocked by

- None - can start immediately.

## User stories addressed

- User stories 4, 5, 7, 8, 10, 11, 20, 21, 22, 23, 25, 33
