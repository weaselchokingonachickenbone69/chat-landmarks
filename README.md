# Chat LandMarks

A **read-only** VS Code companion that makes **GitHub Copilot Chat** sessions legible. It reads Copilot's
on-disk session transcript and renders its own navigable view beside the real Copilot panel, so you can
scan, bookmark, group, and explain a long conversation without scrolling endlessly.

Everything is local and read-only — Chat LandMarks never modifies your Copilot session, and nothing leaves
your machine.

> **Status:** actively built through v5. 202 unit tests green. Packaged as `chat-landmarks-0.2.0.vsix`.

## Features

- **Conversation reader (v1)** — auto-follows your current Copilot session and renders every turn as a
  collapsible "cloud box." Collapsed by default (prompt only, truncated with `…`); expand to see the full
  prompt and Copilot's answer with safe Markdown, code blocks, action chips (edited / tool / reference)
  inline in order, and reasoning behind a toggle.
- **Bookmarks + Contents rail** — one-click star (with an optional name) marks a turn; a session-ordered
  contents rail acts as a table of contents you can click to jump and highlight. Rename / delete on hover.
- **Filter bar** — text search over prompt + answer + label with match highlighting, plus a "★ Bookmarked"
  toggle. Facets compose.
- **Code changes (v2)** — see the exact edits each prompt produced, reconstructed read-only from the
  transcript and grouped per turn.
- **Explain (v3)** — an AI summary of what a turn did, produced **only** through VS Code's Language Model
  API (`vscode.lm`) — the same trust boundary as your existing Copilot. No new keys, no external calls.
- **Turn Groups + split-view Contents (v4)** — save spans of contiguous turns as a "group" that behaves
  like a super-turn (bookmark it, explain it as a whole), navigated from a split-view Contents pane.
- **Settings page (v5)** — an in-app, Copilot-styled settings view (opened from a small gear in the
  bottom-left) that gathers every preference in one place: behavior toggles, which sections an Explain
  includes, three tone dials that shape how it reads, and a color-contrast control.
- **Liveness & friendly degrade** — new turns appear automatically (preserving expand state and scroll
  position, with a "New turns ↓" pill); calm banners explain any unknown/newer format, always reassuring
  that the view is read-only.

## Install (for users)

You do **not** need to build anything to use Chat LandMarks — just install the packaged `.vsix`.

1. Download `chat-landmarks-<version>.vsix` from the [**Releases**](../../releases) page.
2. In VS Code, open the Command Palette (`Cmd/Ctrl+Shift+P`) → **Extensions: Install from VSIX…** and pick
   the downloaded file. (Or, from the Extensions view `⋯` menu → **Install from VSIX…**.)
3. Reload if prompted. Open the **Chat LandMarks** icon in the Activity Bar, or run **Chat LandMarks: Open
   Companion** from the Command Palette, to open the companion beside Copilot Chat.

Requires VS Code `1.90.0` or newer.

## Build from source (for developers)

```bash
npm install
npm test          # run the unit suite (Vitest) — 202 tests across the deep modules
npm run typecheck # tsc --noEmit
npm run build     # bundle to dist/ (esbuild)
npm run package   # build the shareable .vsix (vsce)
```

Press **F5** ("Run Chat LandMarks") to launch an Extension Development Host, then open the companion from the
Activity Bar icon, the `★ Chat LandMarks` status-bar item, or **Chat LandMarks: Open Companion**.

## How it works

Deep, pure, unit-tested modules (no `vscode` dependency) do the real work; thin glue wires them to VS Code:

- `src/transcript/` — replays Copilot's `.jsonl` append-log into a stable `Session` model (the one place
  that knows Copilot's on-disk schema).
- `src/response/` — maps Copilot response parts into ordered answer segments, action chips, reasoning, and
  changed files.
- `src/codechanges/` — reconstructs per-turn diffs from the transcript.
- `src/explain/` — builds the grounded context + instructions sent to `vscode.lm` for summaries.
- `src/bookmarks/`, `src/filter/`, `src/session/` — bookmark store, filter engine, and current-session
  heuristic.
- `src/host/`, `src/webview/`, `src/extension.ts` — filesystem access, the Markdown renderer + webview
  client, and activation / messaging.

Pure modules are covered by Vitest; the VS Code glue is validated live in the Extension Development Host.

## Releasing (for maintainers)

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml). Pushing a
version tag builds the `.vsix` from a clean checkout, runs the checks, and attaches it to a new GitHub
Release:

```bash
npm version patch     # or minor / major — bumps package.json and creates a vX.Y.Z commit + tag
git push --follow-tags
```

## Privacy

Everything is local and read-only. Chat LandMarks reads local Copilot session files and writes only local
preference/bookmark files in VS Code's global storage. AI explanations go through VS Code's Language Model
API — your existing Copilot trust boundary. There is no telemetry and nothing is sent to any third party.

## License

[MIT](LICENSE)
