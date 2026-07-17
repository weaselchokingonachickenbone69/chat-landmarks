## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

Turn the header session name into a **switcher** so the user can review any of the current workspace's
conversations, and control auto-follow. Clicking the session name opens a **native VS Code QuickPick**
listing the current workspace's **non-empty** sessions (title · turn count · relative time). Choosing one
**pins** the companion to it (auto-follow stops jumping to a newer session); a top **"↺ Follow latest
(auto)"** entry returns to automatic tracking. Auto-follow remains the default, and an explicit pin is
**remembered across reloads** so a reload doesn't drop the user back to auto mid-investigation.

This slice is **independent of the code-changes work** (it extends v1's session selection). Introduces the
pure **Session Selector (pinning)** — `chooseSession(candidates, { pinnedSessionId }) → { sessionId, mode:
'auto' | 'pinned' }` — extending v1's `pickCurrentSession`: a valid pin wins; a stale/missing pin falls back
to auto; no pin preserves v1 behavior. The pinned session id persists in the existing UI-preferences store.
The QuickPick, header click target, and command wiring are glue. See PRD → Implementation Decisions
(Modules: Session Selector; Interaction contracts: Header session name; Persistence contract) and Testing
Decisions (module 4).

## Acceptance criteria

- [ ] Clicking the header session name opens a native QuickPick of the current workspace's non-empty sessions, each showing title, turn count, and relative time.
- [ ] Selecting a session pins the view to it; the view no longer auto-switches to a newer session while pinned.
- [ ] A "↺ Follow latest (auto)" entry at the top returns to auto-follow (v1's default behavior).
- [ ] Auto-follow is the default when no pin is set.
- [ ] An explicit pin persists across a reload (stored in the UI-preferences store); a pin that no longer exists falls back to auto.
- [ ] Empty placeholder sessions never appear in the picker and are never landed on.
- [ ] The picker is scoped to the current workspace only.
- [ ] `chooseSession` is covered by unit tests (valid pin, stale pin → auto, no pin → v1 behavior, empties excluded).
- [ ] All existing tests remain green.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 108
- User story 109
- User story 110
- User story 111
- User story 112
- User story 113
- User story 114
- User story 115
