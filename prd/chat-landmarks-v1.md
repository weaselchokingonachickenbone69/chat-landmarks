# PRD — Copilot Chat Companion (working title "Chat LandMarks"), v1

> Status: v1 BUILT (all 8 issues implemented, 39 tests green, packaged). Name/branding deferred. This PRD
> covers v1 only; later stages (code-diffs, AI "Explain", ranges/chapters, cross-session library) are listed
> under Out of Scope. A post-build **UI Refinements** milestone (from a second grilling round) is appended at
> the end of this document. The full decision log lives in the session `plan.md`.

## Problem Statement

When I work with GitHub Copilot Chat on a real task, the session becomes long and dense. The model
reads files, edits code, runs commands, reasons, and answers — and it scrolls by fast. Afterwards I
struggle to keep track of what happened: important information ends up scattered across different
parts of a long conversation, and there is no good way to mark "this is the moment that mattered" or
to jump back to it later. I feel like a passenger who cannot easily look back and understand the
agentic process that just ran. Copilot's own panel gives me no way to bookmark a prompt, label it in
my own words, get a clean table-of-contents view of the session, or quickly find the turn where a
particular thing was discussed or changed.

## Solution

A companion VS Code extension that opens its **own read-only view beside the Copilot Chat panel** and
makes a Copilot session **legible**. It reads Copilot's on-disk session transcript for the current
workspace and renders it as a clean, scannable stack of collapsible "cloud box" bubbles — one per
turn — styled to feel native to VS Code and consistent with Copilot's chat look. By default every turn
is collapsed to just its prompt (truncated with `…`), so the whole session reads like a table of
contents. Expanding a turn reveals the full prompt and Copilot's full response, rendered faithfully
(markdown, syntax-highlighted code, and inline chips showing the actions the agent took, in the order
they happened).

On top of that view, I can **bookmark** any turn with one click, optionally give it a **name** in my
own words, and later **jump straight to it** from a bookmarks rail that acts as a session
table-of-contents. A **filter bar** lets me narrow the session by text (matching the prompt, the
answer, or my bookmark labels) and by a "★ bookmarked only" toggle. The view **auto-follows my current
Copilot session** and updates as I keep chatting in the real Copilot panel — I never leave Copilot; the
companion simply mirrors the same session and adds navigation, labels, and search.

Everything is **local and read-only**: it reads Copilot's local files and writes only a single local,
shareable `bookmarks.json`. Nothing leaves my machine, and it can never corrupt Copilot's data.

## User Stories

1. As a developer, I want the companion to open beside my Copilot Chat panel, so that I can read the conversation and keep chatting in Copilot at the same time.
2. As a developer, I want an activity-bar icon for the companion, so that I have a discoverable "home" for the tool and can open it with one click.
3. As a developer, I want a persistent status-bar button, so that I can quickly re-open the companion without hunting through menus.
4. As a developer, I want to open the companion from the command palette, so that I can bind a keyboard shortcut to it.
5. As a developer, I want the companion to automatically reflect my current/active Copilot session, so that I don't have to pick a session from a list every time.
6. As a developer, I want the current session to be detected from the most recently active session file, so that opening the companion "just shows the one I'm working in."
7. As a developer, I want every turn shown as a bubble styled like Copilot's chat, so that the companion feels native and trustworthy sitting next to Copilot.
8. As a developer, I want all turns collapsed by default, so that a long session reads as a compact table of contents I can scan quickly.
9. As a developer, I want a collapsed bubble to show only my prompt, truncated with "…" when it's long, so that the stack stays scannable.
10. As a developer, I want each collapsed bubble to show a turn number, so that I can orient myself and reference specific turns.
11. As a developer, I want a marker on turns that changed code (e.g. "✎ 3"), so that I can spot the turns that actually mattered while scanning.
12. As a developer, I want a star control on each turn, so that I can bookmark it with a single click.
13. As a developer, I want a bookmarked turn to look visibly different (a persistent star), so that I can tell at a glance which turns I've marked.
14. As a developer, I want to expand a turn with a simple arrow/chevron, so that I can read the full prompt and Copilot's full response on demand.
15. As a developer, I want the expanded answer rendered as real markdown with syntax-highlighted code, so that it's as readable as it is in Copilot.
16. As a developer, I want the rendering to match my current VS Code theme, so that it looks native without configuration.
17. As a developer, I want the agent's actions shown as compact chips inline in the order they happened (read → edit → run), so that I can understand the process the agent followed.
18. As a developer, I want the model's "thinking"/reasoning hidden behind a toggle, so that the answer stays clean but I can inspect the reasoning when I want to.
19. As a developer, I want large tool outputs and noise summarized into chips rather than dumped raw, so that the view stays clean and legible.
20. As a developer, I want a "collapse all / expand all" control, so that I can reset the view or open everything at once.
21. As a developer, I want to bookmark a turn and be prompted for an optional name, so that I can label the moment in my own words — or skip naming with a single keypress.
22. As a developer, I want naming to use the native VS Code input box, so that it feels idiomatic and never looks like a clunky custom dialog.
23. As a developer, I want a bookmark's custom name shown in bold above the truncated prompt in the collapsed bubble, so that I recognize the moment by my own words, not just the prompt text.
24. As a developer, I want a bookmarks rail beside the conversation, so that I have a table of contents of everything I've marked in this session.
25. As a developer, I want the rail ordered by position in the session, so that reading it top-to-bottom walks me through the session's key moments in narrative order.
26. As a developer, I want each rail row to show my custom label (or the prompt snippet if unnamed) plus the turn number, so that I can identify each bookmark quickly.
27. As a developer, I want to click a rail row and have the conversation scroll to and highlight that turn, so that I can jump straight to what I marked.
28. As a developer, I want to rename a bookmark from the rail, so that I can improve my labels as my understanding grows.
29. As a developer, I want to delete a bookmark from the rail, so that I can keep my table of contents relevant.
30. As a developer, I want an empty-state message in the rail when I have no bookmarks, so that I know how to start.
31. As a developer, I want a filter bar above the conversation, so that I can narrow a long session to what I care about.
32. As a developer, I want to type text and have the stack narrow to turns whose prompt, answer, or bookmark label matches, with the matches highlighted, so that I can find information anywhere in the session.
33. As a developer, I want a "★ bookmarked only" toggle in the filter bar, so that I can collapse the session down to just the turns I've marked.
34. As a developer, I want filter facets to combine (e.g. bookmarked AND matching "auth"), so that I can zero in precisely.
35. As a developer, I want search to work on any existing session, including ones I never bookmarked, so that the tool is useful the very first time I open it.
36. As a developer, I want the companion to update when I send a new prompt in Copilot, so that it stays in sync with the live session.
37. As a developer, I want a new turn to appear as a new collapsed bubble at the bottom, so that liveness feels smooth and unobtrusive.
38. As a developer, I want the view not to yank me to the bottom while I'm reading or bookmarking higher up, so that updates never disrupt what I'm doing.
39. As a developer, I want a subtle "new turn ↓" affordance when I'm scrolled up, so that I know new content arrived without being interrupted.
40. As a developer, I want my expanded/collapsed state, scroll position, and in-progress bookmark naming preserved when the session updates, so that I never lose my place.
41. As a developer, I want a friendly message when there's no Copilot session for this workspace yet, so that I understand the tool works once I start chatting.
42. As a developer, I want the view to degrade gracefully and reassure me my data is safe if Copilot's storage format changes, so that the tool never looks broken or scary.
43. As a developer, I want a calm "showing what we can" banner if the session uses a newer/unknown format, so that I still get value from a best-effort render.
44. As a developer, I want the companion to be strictly read-only, so that I never worry it could corrupt my Copilot history or lose work.
45. As a developer, I want a guarantee that nothing leaves my machine, so that I can use it (and demo it) on proprietary code with confidence.
46. As a developer, I want my bookmarks stored in a single local JSON file, so that I can inspect, back up, or share them if I choose.
47. As a developer, I want my bookmarks to persist across restarts and across workspaces, so that my table of contents is durable and available wherever I work.
48. As a developer preparing a demo, I want to package the extension as a shareable file, so that I can hand it to my manager to try.
49. As a manager trying the tool, I want to see an obvious icon and a clear view, so that I understand what it does without a walkthrough.
50. As a developer, I want the companion to be poppable into its own floating window, so that I can arrange it however suits my screen.
51. As a developer, I want the tool to never open files by itself, so that it stays a calm, non-intrusive companion.
52. As a developer, I want the collapsed prompt bubble to never show response content, so that the table-of-contents view stays terse and scannable.

## Implementation Decisions

**Data source and reading**
- The companion reads Copilot's **unofficial on-disk storage, strictly read-only**, behind a single
  swappable **adapter** so all schema knowledge is isolated in one place.
- Per-workspace transcript lives in a Copilot `chatSessions/<sessionId>.jsonl` file; the companion
  finds the current workspace's folder via the extension's own storage location (no path guessing).
- The transcript is an **append-log**: the first line is a full snapshot; later lines are patch
  operations. Replaying them reconstructs the list of turns. This mechanic has been **spike-validated**
  against real sessions (see Further Notes).

**Internal model (anti-corruption layer)**
- The adapter emits our own **stable internal model**, decoupled from Copilot's schema: a `Session`
  containing ordered `Turn`s. Each `Turn` exposes a stable turn id, a prompt, an ordered list of answer
  segments (prose/code) and action chips, a "files changed" summary, timestamp, and model/mode.
- Turns are anchored by a **stable per-turn id** (not array index) so bookmarks never drift when the
  session grows or turns are regenerated.

**Modules (deep, testable interfaces)**
- **Transcript Parser** — input: raw transcript bytes; output: `Turn[]`. Encapsulates append-log replay
  (set / append-at-index operations), tolerance of a truncated final line (mid-write), and the mapping
  from Copilot's schema to the internal model. Deep and pure.
- **Response-Part Mapper** — input: a turn's raw response parts; output: ordered render segments and
  chips, with noise suppressed and reasoning marked as toggle-hidden. Encodes the verified part-kind
  taxonomy (prose, reasoning, tool invocation, code-edit, undo/checkpoint, inline reference, etc.). Pure.
- **Bookmark Store** — interface: list, add, rename, remove; bookmarks keyed by
  `{sessionId, startRequestId, endRequestId}` (single-turn ⇒ start == end). In-memory model with
  debounced write-through to a single global JSON file (all workspaces). Hides persistence entirely.
- **Filter Engine** — input: turns + `{query, bookmarkedOnly}` + the bookmark set; output: matching turns
  with highlight ranges. Facets compose with AND semantics; matches prompt + answer + bookmark label. Pure.
- **Session Locator** — a pure "pick current session" heuristic (choose the most-recently-modified
  transcript from a list of `{path, mtime}`), plus a thin file-watcher wrapper that debounces change
  events (~200 ms) and triggers a re-read.

**Modules (shallow, presentation/glue)**
- **Webview UI** — a single self-contained webview presenting two panes (conversation stack + bookmarks
  rail) plus the filter bar. Renders markdown and syntax-highlighted code, themed via VS Code's own CSS
  theme variables so it matches the active theme. Handles collapse/expand, the filter bar, and reconciling
  incoming updates by stable turn id while preserving local UI state.
- **Extension Controller / glue** — activation, command registration, activity-bar icon, status-bar
  button, opening the webview beside Copilot, and host↔webview messaging that wires the Parser, Bookmark
  Store, Filter Engine, and Session Locator to the view.

**UI / interaction contracts**
- The companion opens as **our own webview pane beside Copilot** (a split editor group; poppable to a
  floating window). We can place our pane; we cannot move Copilot's, so Copilot is expected to stay docked.
- **Collapsed bubble** = truncated prompt (`…` overflow) + turn number + a "files changed" marker + star;
  a bookmarked turn additionally shows its **bold custom label above the prompt**. It never shows response
  content.
- **Expanded turn** = full prompt + full response, with action chips inline in real order and a
  "show reasoning" toggle; beside the disclosure arrow sit two **staged** per-turn buttons,
  `Show code changes` and `Explain` (behavior defined but implemented in later stages).
- **Bookmark creation** = one-click star → native VS Code input box asking for an **optional** name
  (type + Enter to name, Esc/empty to save unnamed).
- **Bookmarks rail** = current session only, ordered by session position; row = label-or-snippet + turn
  number; click scrolls + highlights; rename/delete on hover.
- **Filter bar** = text search (prompt + answer + label, with highlighting) + a "★ bookmarked only"
  toggle; extensible to more facets later.
- **Liveness** = turn-complete refresh. A new prompt in Copilot produces a new collapsed bubble; updates
  reconcile by stable turn id and preserve expanded state, scroll position, and in-progress naming. Scroll
  is not forced when the user is scrolled up; a subtle "new turn ↓" affordance is shown instead.

**Persistence contract**
- Bookmarks are stored in a **single global JSON file** in the extension's global storage. Schema:
  `{ sessionId, startRequestId, endRequestId, description, createdAt }`. v1 creates single-turn bookmarks
  only (ranges arrive later, no migration needed).

**Privacy contract**
- v1 performs **no network I/O and emits no telemetry**. It reads local files and writes the local
  bookmarks file only. The later "Explain" feature will use only VS Code's Language Model API (the user's
  existing Copilot trust boundary) and will say so in-UI.

## Testing Decisions

**What makes a good test here:** tests exercise **external behavior through a module's public interface**,
not its internals. They assert on the stable internal model and observable outputs (given these transcript
bytes, produce these turns; given this query, produce these matches), never on private helpers or exact
DOM. Because the risky logic lives in **pure, deep modules** with simple interfaces, it can be tested in
isolation with no VS Code host and no webview.

**Modules committed to tests in v1 (the 5 deep logic modules):**
1. **Transcript Parser** — the highest-value target. Tested with **golden-file `.jsonl` fixtures** captured
   from real sessions (tiny, multi-turn, tool-heavy, truncated-final-line). Assertions: correct turn count,
   verbatim prompt reconstruction, correct answer text, resilience to a mid-write truncated line, and stable
   turn ids across appends. These fixtures double as **regression canaries** for Copilot format changes.
2. **Response-Part Mapper** — tested with representative response arrays covering every known part-kind.
   Assertions: prose vs code segmentation, action chips produced in correct order, reasoning marked hidden,
   noise suppressed, code-edit and inline-reference metadata surfaced.
3. **Bookmark Store** — tested against a temp/global directory. Assertions: add/list/rename/remove behavior,
   correct keying by session + turn range, and a persistence round-trip (write then reload yields the same
   bookmarks). Debounced writes verified by their observable end state, not timing internals.
4. **Filter Engine** — tested as a pure function. Assertions: text matches across prompt/answer/label,
   correct highlight ranges, the bookmarked-only facet, and AND-composition of facets.
5. **Session Locator (heuristic)** — the pure "pick current" function tested with synthetic `{path, mtime}`
   lists (ties, empty list, single entry). The file-watcher wrapper is thin glue and is not unit-tested.

**Not unit-tested in v1 (by decision):** the Webview UI rendering/DOM and the Extension Controller/glue.
These change often and are shallow; they are validated manually in the Extension Development Host and, if
desired later, by a small number of integration/e2e tests.

**Prior art:** the golden-fixture approach mirrors the read-only replay spike already performed in this
project (a standalone script that replayed real `.jsonl` files and asserted reconstruction), which is the
conceptual template for the Transcript Parser's test suite.

## Out of Scope

- **v2 — Code changes:** a `Show code changes` view that reflects a turn's diff **only in already-open
  files** (never auto-opening files), sourced from Copilot's editing-session data, git, and local history.
- **v3 — Explain:** an AI summary of a turn (prompt, answer, code changes, and why), rendered into a
  **single reusable, persistent panel** that retargets to the explained turn and stays open until closed.
  Uses only VS Code's Language Model API.
- **v4 — Ranges / chapters / multi-select:** contiguous multi-turn selection, range bookmarks ("chapters")
  as collapsible headers in the rail, and collective Explain / collective range-diff.
- **Cross-session bookmarks library and search** across all sessions/workspaces (the global JSON file is
  the seed for this, but the browsing/search UI is later).
- **Live token-by-token streaming** of responses (turn-complete refresh is used instead).
- **Controlling, scrolling, annotating, or injecting UI into Copilot's own chat panel** (not possible via
  supported APIs; the companion renders its own view instead).
- **Any write to Copilot's data**, telemetry, or network calls.
- **Final name and branding**, marketplace publishing, and multi-editor support beyond the demo target.

## Further Notes

- **North star:** make the agentic engineering process **legible to humans** — a read-only companion that
  lets a person look back and truly understand what happened, and stay engaged instead of feeling like a
  passenger.
- **Mirror, don't replace:** the user keeps chatting in the real Copilot (keeping its agent, tools, and
  edits); the companion renders a live-updating, navigable replica alongside. Building a separate chat on
  the Language Model API was explicitly rejected because it would lose Copilot's agent.
- **Spike validation (already done, read-only):** the append-log replay was proven against real sessions
  ranging from tiny to 44 MB — zero parse errors, 100% prompt reconstruction, ~96–100% answer
  reconstruction, and a 44 MB / 144-turn session replayed in ~0.3 s. A full re-read on each change is
  therefore fine for v1; incremental tailing is a far-future optimization. The response part-kind taxonomy
  was enumerated from real data and grounds the Response-Part Mapper.
- **Risk posture:** read-only means the tool cannot corrupt Copilot or lose data. Copilot's format is
  versioned, so the adapter **detects and degrades** gracefully. All schema knowledge is isolated in the
  adapter; golden-file fixtures act as canaries; the VS Code version can be pinned for demos. Realistic
  worst case is "an update lands and the pane shows a best-effort/degraded view until fields are re-mapped."
- **Bonus finding:** code-edit operations are embedded inline in the transcript, giving the later
  code-diff feature a simpler secondary data source in addition to Copilot's editing-session files.
- **Development & distribution:** developed and tested in a VS Code Extension Development Host (a separate
  window, so normal Copilot use is unaffected), and packaged as a shareable extension file for the manager
  demo.
- **Current-session detection caveat:** "current" is inferred from file activity because Copilot's UI focus
  is not observable; a manual switch (via the later global sessions list) covers mis-guesses.
- The full decision log (28 locked decisions with rationale) is maintained in the session `plan.md`.

---

# v1 UI Refinements (post-build polish milestone)

After using the built extension, a second grilling round produced a focused set of UI refinements. These
do not change the product's purpose or its tested core logic; they make the companion cleaner, more
space-efficient, and more legible — especially in a narrow window. Decisions 29–38 in `plan.md`.

## Problem Statement (refinements)

Using the companion beside Copilot, several things get in the way: the bookmarks rail is always open and
eats horizontal space with no way to collapse or resize it; the fixed left gutter (star stacked over a turn
number over an edit count) wastes width that the prompt needs, especially when the pane is small; the
collapsed cards feel cluttered with cold numbers (turn index, timestamp, edit count) that don't help
scanning; the bookmark label is only bold, so it blends into the prompt; long words and unbroken tokens
leak outside their boxes when things get narrow; and the header says "mirroring current session," which is
internal jargon rather than something meaningful.

## Solution (refinements)

The turn card loses its left gutter entirely: a collapsed bubble becomes just the prompt, an accent-colored
bookmark label (when present), and a star in the top-right corner. Cold metadata disappears from the
collapsed view — the turn number appears only on hover, and richer details (time, model/mode, files
touched) appear only when a turn is expanded. The bookmarks rail becomes collapsible (a toolbar toggle with
a live count, plus a header chevron), defaults to collapsed, and is freely resizable by dragging a splitter,
with its state and width remembered. When the whole pane is dragged too narrow to hold both, the rail
temporarily auto-collapses to protect the conversation, then restores itself when there's room again. Text
never leaks its container anywhere. The header shows the session's real title and turn count with a small
"live" pulse when a new turn arrives. The layout is responsive: comfortable at normal width, condensing to
icon buttons and tighter spacing when small, and always themed to look native.

## User Stories (refinements)

53. As a developer, I want the bookmarks rail to collapse, so that the conversation can use the full width when I don't need my bookmarks visible.
54. As a developer, I want a toolbar toggle that shows a live count of my bookmarks, so that I can open and close the rail and know how many I have at a glance.
55. As a developer, I want the rail collapsed by default, so that the companion starts compact and I opt in to the rail when I want it.
56. As a developer, I want my rail open/closed choice remembered across sessions, so that the tool stays how I left it.
57. As a developer, I want to drag a handle to resize the rail, so that I can control how much space it takes versus the chat.
58. As a developer, I want the rail width clamped to sensible minimum and maximum, so that it never becomes unusably thin or swallows the conversation.
59. As a developer, I want my chosen rail width remembered, so that I don't have to readjust it every time.
60. As a developer, I want the left gutter removed and the star moved into the card's top-right corner, so that the prompt gets the full width.
61. As a developer, I want a collapsed card to show only the prompt, my label, and the star, so that the stack reads as a clean table of contents.
62. As a developer, I want the turn number to appear only on hover, so that a reference handle exists without cluttering the view.
63. As a developer, I want per-turn metadata (time, model/mode, files touched) shown only when I expand a turn, so that detail is available on demand without crowding the list.
64. As a developer, I want my bookmark label emphasized with an accent color and a star icon, so that it clearly reads as my own note and stands apart from the prompt.
65. As a developer, I want a bookmarked card to carry a subtle accent on its border, so that I can spot marked turns even while collapsed.
66. As a developer, I want text to never spill outside its box — in the rail, the prompt, the label, or the answer — so that the UI never looks broken.
67. As a developer, I want long unbroken tokens (URLs, file paths) to wrap or truncate, and code blocks to scroll, so that nothing overflows the layout.
68. As a developer, I want the rail to auto-collapse when the pane is too narrow for both, so that the conversation always keeps a usable minimum width.
69. As a developer, I want that auto-collapse to be temporary and restore my rail when I widen the pane again, so that the tool respects my intent.
70. As a developer, I want the header to show the session's real title and turn count instead of jargon, so that I know which conversation I'm looking at.
71. As a developer, I want a small "live" indicator when a new turn arrives, so that I can tell the view is current without it jumping around.
72. As a developer, I want the layout to condense to icon buttons and tighter spacing when the pane is small, so that it stays clean and native at any size.
73. As a developer, I want to still create bookmarks while the rail is collapsed, so that collapsing the rail never blocks the core action.

## Implementation Decisions (refinements)

- **Turn-card anatomy:** remove the fixed left gutter. The star moves to the card's top-right (hover-revealed
  when not bookmarked, persistent when bookmarked). The collapsed card renders only the prompt, the label
  (when bookmarked), and the star. The turn number is hover-only. The edit-count marker is removed from v1
  and deferred to the code-changes stage, where it becomes a real click target.
- **Expanded detail line:** timestamp, model/mode, and files-touched render only in the expanded view, as a
  subtle detail line — not on collapsed cards.
- **Bookmark label emphasis:** the label uses an accent color matched to the "bookmarked" star color, a star
  prefix, and bold weight; bookmarked cards also get a subtle border accent so they're spottable when
  collapsed. The star, label, and card accent form one visual family.
- **Rail collapse:** the rail is collapsible via a toolbar toggle (showing a live bookmark count) and a header
  chevron; both drive one persisted state. Collapsed means fully hidden. Default is collapsed.
- **Rail resize:** a draggable splitter on the conversation/rail border sets the rail width, clamped to a
  sensible minimum and a maximum of about half the pane. The splitter shows a resize cursor and hover
  highlight and reflows live while dragging.
- **Persistence of UI preferences:** the rail's collapsed state and width persist in the extension's global
  storage (the same durable location as bookmarks), so they survive a full close and reopen, and apply
  globally as a UI preference. This introduces a small UI-preferences store distinct from the bookmark store.
- **Responsive narrow-pane behavior:** because a webview cannot refuse to shrink (VS Code owns panel sizing),
  the rail auto-collapses when the pane is narrower than roughly the rail minimum plus a usable chat minimum.
  This auto-collapse is a temporary override of the user's remembered intent; when the pane widens past the
  threshold, the rail is restored to the user's chosen state. While too narrow, the rail toggle communicates
  that widening will reveal the rail rather than fighting for space.
- **Overflow containment:** every flexible container that holds text is given a zero minimum width so it can
  shrink, and text uses word-breaking/wrapping; code blocks scroll horizontally rather than overflowing. This
  is treated as a correctness fix applied uniformly across the rail rows, prompt, label, and answer.
- **Header content:** the header shows the session's title (from the transcript's stored custom title) and the
  turn count, replacing the word "mirroring." A small "live" indicator pulses when a new turn is detected.
  This requires the transcript parser to surface the session title in the internal model.
- **Responsive density:** the layout is comfortable at normal width and condenses below a width breakpoint —
  tighter padding and toolbar buttons reduced to icons with tooltips — themed with VS Code's own spacing,
  typography, and color variables so it reads as native at any size. Final spacing is tuned by eye after
  seeing it live.
- **Interaction integrity:** clicking the star toggles the bookmark without also toggling card expansion;
  clicking elsewhere on the card toggles expansion; the splitter drag does not select text or trigger card
  clicks.

## Testing Decisions (refinements)

- **Only one change touches a deep, pure module:** the transcript parser now surfaces the session title. This
  gets a unit test in the same golden-fixture style as the existing parser tests (given a snapshot whose
  stored custom title is X, the parsed session's title is X; absent a title, it is empty). This keeps the
  parser's behavior externally specified.
- **Everything else is presentation/glue** (webview styles, client rendering, splitter drag, responsive
  breakpoints, and the small UI-preferences persistence). Consistent with the existing testing decisions,
  these are validated manually in the Extension Development Host and by the existing headless smoke test, not
  by unit tests, because they are shallow and change often. The UI-preferences persistence, if it grows
  logic worth pinning, can adopt the same round-trip test approach used for the bookmark store.
- **Regression guard:** the existing 39 tests across the five deep modules must stay green, since the
  refinements do not change parsing, response mapping, bookmarking, filtering, or session selection.

## Out of Scope (refinements)

- The `✎` edit-count marker and any code-change affordance remain deferred to the code-changes stage (v2).
- No new facets are added to the filter bar in this milestone.
- Per-session or per-workspace UI preferences (the rail state is a single global preference).
- Theming beyond VS Code's own variables; no custom color pickers or settings UI.
