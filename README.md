<div align="center">

# 🔖 Chat LandMarks

### Make long GitHub Copilot Chat sessions legible.

Navigate, bookmark, group, and explain your Copilot conversation from a
**read-only companion panel** that sits beside Chat and never touches it.

[![Release](https://img.shields.io/github/v/release/weaselchokingonachickenbone69/chat-landmarks?sort=semver&display_name=tag&color=007ACC)](https://github.com/weaselchokingonachickenbone69/chat-landmarks/releases/latest)
[![Release build](https://img.shields.io/github/actions/workflow/status/weaselchokingonachickenbone69/chat-landmarks/release.yml?label=release%20build)](https://github.com/weaselchokingonachickenbone69/chat-landmarks/actions/workflows/release.yml)
![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.90.0-007ACC?logo=visualstudiocode&logoColor=white)
![Tests](https://img.shields.io/badge/tests-208%20passing-brightgreen)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**[Features](#features)** · **[Install](#install)** · **[Usage](#usage)** · **[Architecture](#architecture)** · **[Privacy](#privacy)** · **[License](#license)**

</div>

---

> **Read-only. Local. Private.** Chat LandMarks never modifies your Copilot session, and nothing ever leaves your machine.

## What it does

GitHub Copilot Chat is great for the *current* question — but a long session becomes a wall of scrollback.
The prompt you want is 40 turns up, the diff you need is buried in a tool call, and there's no way to mark
"this one mattered."

**Chat LandMarks reads Copilot's own on-disk session transcript and renders a parallel, navigable view beside
it** — so you can scan the whole conversation at a glance, bookmark the turns that matter, see exactly what
each prompt changed, and get an AI summary of any stretch, all without scrolling endlessly or touching your
real chat.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/image_3c4ae8.jpg" alt="Companion panel beside Copilot Chat" /><br/><sub>The companion beside native Copilot Chat</sub></td>
    <td width="50%"><img src="docs/screenshots/image_3c4a92.jpg" alt="Per-turn code changes and AI Explanation" /><br/><sub>Per-turn code changes and AI explanations</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/image_3c4ab2.png" alt="Bookmarks and Filter" /><br/><sub>Bookmarked turns and filtering</sub></td>
    <td width="50%"><img src="docs/screenshots/image_3c4b0e.jpg" alt="Turn Groups and Contents Rail" /><br/><sub>Turn Groups and Contents rail</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/image_3c9ca6.png" alt="Groups Sidebar" /><br/><sub>Navigating multiple groups</sub></td>
    <td width="50%"><img src="docs/screenshots/image_3c9cc6.png" alt="In-app Settings" /><br/><sub>Detailed in-app settings</sub></td>
  </tr>
</table>

## Features

- **📖 Conversation reader** — auto-follows your current Copilot session and renders every turn as a
  collapsible "cloud box." Collapsed by default (prompt only, truncated with `…`); expand for the full prompt
  and Copilot's answer with safe Markdown, code blocks, inline action chips (edited / tool / reference) in
  order, and reasoning behind a toggle.
- **🔖 Bookmarks + Contents rail** — one click stars a turn (with an optional name); a session-ordered
  Contents rail acts as a table of contents you can click to jump to and highlight any turn. Rename or delete
  on hover.
- **🔍 Filter bar** — text search across prompt, answer, and label with match highlighting, plus a
  **★ Bookmarked-only** toggle. Facets compose.
- **📝 Code changes** — see the exact edits each prompt produced, reconstructed read-only from the transcript
  and grouped per turn.
- **💡 Explain** — an AI summary of what a turn did, produced **only** through VS Code's Language Model API
  (the same trust boundary as your existing Copilot — no new keys, no external calls). Choose a turn-by-turn
  or an overall explanation.
- **🗂️ Turn Groups** — save a span of contiguous turns as a "group" that behaves like a super-turn: bookmark
  it, explain it as a whole, and navigate it from a split-view Contents pane.
- **⚙️ In-app settings** — a Copilot-styled settings page (opened from a gear in the corner) that gathers
  every preference in one place: behavior toggles, which sections an Explain includes, tone dials that shape
  how it reads, and a whole-theme color-contrast control (low → extra high).
- **🔄 Liveness & friendly degrade** — new turns appear automatically, preserving your expand state and scroll
  position (with a "New turns ↓" pill); calm banners explain any unknown or newer transcript format, always
  reassuring you the view is read-only.

## Requirements

- **VS Code** `1.90.0` or newer.
- **GitHub Copilot Chat** installed and in use — Chat LandMarks reads its local session transcripts, so you
  need at least one Copilot Chat session for there to be anything to show.
- The **Explain** feature uses VS Code's Language Model API, which needs a model provider such as GitHub
  Copilot.

## Install

You don't need to build anything — just install the packaged `.vsix`.

1. Download **`chat-landmarks-<version>.vsix`** from the
   [**latest release**](https://github.com/weaselchokingonachickenbone69/chat-landmarks/releases/latest).
2. In VS Code, open the Command Palette (`Cmd/Ctrl + Shift + P`) → **Extensions: Install from VSIX…** and pick
   the file. _(Or use the Extensions view `⋯` menu → **Install from VSIX…**.)_
3. Reload if prompted.

> Chat LandMarks is distributed as a VSIX through GitHub Releases — it isn't on the VS Code Marketplace (yet).

## Usage

Open the companion any of these ways:

- Click the **Chat LandMarks icon** in the Activity Bar, then **Open Companion**.
- Click the **🔖 Chat LandMarks** item in the status bar (bottom-right).
- Run **Chat LandMarks: Open Companion** from the Command Palette.

The companion opens beside your editor and immediately follows your active Copilot Chat session. From there:
click a turn to expand it, hover to bookmark, use the Contents rail to jump around, group a span of turns, and
open the gear for settings.

## Build from source

```bash
npm install
npm test          # Vitest — 208 unit tests across the deep modules
npm run typecheck # tsc --noEmit
npm run build     # bundle to dist/ with esbuild
npm run package   # build the shareable .vsix with vsce
```

Press **F5** ("Run Chat LandMarks") to launch an Extension Development Host, then open the companion from the
Activity Bar icon, the status-bar item, or **Chat LandMarks: Open Companion**.

## Architecture

Deep, pure, unit-tested modules (with **no `vscode` dependency**) do the real work; thin glue wires them to
VS Code:

| Module | Responsibility |
| --- | --- |
| `src/transcript/` | Replays Copilot's `.jsonl` append-log into a stable `Session` model — the one place that knows Copilot's on-disk schema. |
| `src/response/` | Maps Copilot response parts into ordered answer segments, action chips, reasoning, and changed files. |
| `src/codechanges/` | Reconstructs per-turn diffs from the transcript. |
| `src/explain/` | Builds the grounded context + instructions sent to the Language Model API. |
| `src/bookmarks/`, `src/filter/`, `src/session/` | Bookmark store, filter engine, and current-session heuristic. |
| `src/host/`, `src/webview/`, `src/extension.ts` | Filesystem access, the Markdown renderer + webview client, and activation / messaging. |

Pure modules are covered by Vitest; the VS Code glue is validated live in the Extension Development Host.

## Releasing

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml). Pushing a version
tag builds the `.vsix` from a clean checkout, runs the checks, and attaches it to a new GitHub Release:

```bash
npm version patch      # or minor / major — bumps package.json and creates a vX.Y.Z commit + tag
git push --follow-tags # pushes the commit and tag → triggers the workflow
```

## Privacy

Everything is local and read-only. Chat LandMarks reads local Copilot session files and writes only local
preference/bookmark files in VS Code's storage. AI explanations go through VS Code's Language Model API — your
existing Copilot trust boundary. **There is no telemetry, and nothing is sent to any third party.**

## Roadmap

- A full **split-view layout mode** — a persistent table-of-contents column (all prompts, bookmarks
  highlighted) beside the conversation.

## License

[MIT](LICENSE) © Advaith Giridhar
