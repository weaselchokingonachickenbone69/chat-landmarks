## Problem Statement

Chat LandMarks's behavior is currently fixed or scattered. A couple of preferences exist but live in
inconsistent places: one is a native VS Code setting (confirm-before-delete), others are implicit defaults
baked into the code (double-click renames a bookmark, the Contents pane remembers its last open state), and
the AI "Explain" feature always produces the same sectioned output in the same voice with no way to tune it.
There is no single place a user can go to see and change how the companion behaves, and no way to shape what
an explanation contains or how it reads. As the tool is used daily and demoed, users want to make it *theirs*.

## Solution

A dedicated **Settings page inside the companion** — a full-view mode opened from a small gear in the
bottom-left corner. It gathers every preference into one styled, grouped page: behavior toggles, the AI
Explain configuration (which sections an explanation includes, and three tone dials that shape how it reads),
and an appearance dial for accent intensity. Changes apply live and save automatically; a "Restore defaults"
button resets everything. All preferences persist globally so they follow the user across projects. Opening
settings cleanly exits any transient mode (group focus / range-select) and returns to the normal conversation
when closed.

## User Stories

1. As a user, I want a gear icon in the bottom-left of the companion, so that I can open settings from anywhere without hunting through menus.
2. As a user, I want the settings page to open in the same pane as a full view, so that I stay in one place instead of juggling extra panels.
3. As a user, I want a clear way to close settings and return to my conversation, so that I never feel stuck in a mode.
4. As a user, I want my preferences to persist across every workspace, so that the companion behaves the same everywhere I work.
5. As a user, I want changes to apply the moment I make them, so that I get immediate feedback and never lose a change.
6. As a user, I want a "Restore defaults" button (with a confirm), so that I can undo my tinkering in one step.
7. As a user, I want to turn the "confirm before deleting a bookmark or group" prompt on or off, so that I control how safe vs. fast deletion feels.
8. As a user, I want to toggle whether double-clicking a bookmark's name renames it, so that the gesture doesn't fire when I don't want it to.
9. As a user, when double-click-to-rename is off, I want to still rename bookmarks from the Contents pane, so that I never lose the ability to rename.
10. As a user, I want to choose whether the Contents pane opens automatically, stays closed, or remembers its last state when the companion opens, so that it matches my workflow.
11. As a user, I want to choose which sections an AI explanation includes, so that I only get the parts I care about.
12. As a user, I want to include or exclude the "What you asked" section, so that I can skip restating my own prompt when I don't need it.
13. As a user, I want to include or exclude the "What Copilot did" section, so that I can control the step-by-step detail.
14. As a user, I want to include or exclude the "Code changes" section, so that I can focus on or away from the diffs.
15. As a user, I want to include or exclude the "Commands run" section, so that terminal detail appears only when useful.
16. As a user, I want an "Explain diagrams" section that describes any diagram Copilot already produced, so that flowcharts and sequence diagrams get explained when present.
17. As a user, I want to include or exclude the "Why" section, so that I can get or skip the rationale.
18. As a user explaining a group, I want an optional "Turn-by-turn breakdown" section, so that I can see each turn's contribution within the group.
19. As a user, I want the same section choices to apply to both single-turn and group explanations, so that I configure it once.
20. As a user, I want a Length dial (Short / Medium / Long), so that I control how verbose the explanation is.
21. As a user, I want a Register dial (Plain / Balanced / Technical), so that the vocabulary matches my audience.
22. As a user, I want a Focus dial (Recap / Balanced / Reasoning), so that I can bias toward what happened vs. why it was done.
23. As a user, I want the three dials to default to their middle setting, so that out-of-the-box explanations are neutral.
24. As a user, I want my Explain settings to take effect on the next explanation I generate or regenerate, so that I can retune and re-run.
25. As a user, I want an Accent intensity dial (Subtle / Default / Vivid), so that the colored ambient cues match my taste.
26. As a user, I want the accent dial to only affect the ambient washes and tints (not the gold bookmark star or the meaningful colored borders), so that legibility and meaning are preserved at every setting.
27. As a user, I want accent changes to preview live as I move the dial, so that I can see the effect immediately.
28. As a user, I want settings grouped into clear sections (Behavior, AI Explain, Appearance), so that the page is easy to scan.
29. As a user, I want opening settings to exit a group focus view or range-select mode, so that I'm never in two modes at once.
30. As a user, I want the gear hidden while I'm mid-way through selecting a range to group, so that I don't accidentally derail the gesture.
31. As a user, I want the gear available while viewing a group, so that I can jump to settings and it cleanly exits the group.
32. As a user, I want the settings page to look and feel like the rest of the companion (native VS Code theming), so that it feels cohesive.
33. As a user, I want my old confirm-before-delete preference to live in the same place as everything else, so that there's one source of truth.
34. As a user, I want the companion to keep updating in the background (e.g. a live response) while I'm in settings, so that I don't miss anything when I return.

## Implementation Decisions

- **Settings surface:** a full-view mode inside the existing single webview (reusing the group focus-view
  mode-swap pattern), opened from a new small persistent gear anchored bottom-left. Closing returns to the
  normal conversation. Only one of {normal, group focus, range-select, settings} is active at a time; entering
  settings exits any transient mode. The gear is hidden during range-select and visible during a group focus view.
- **Persistence & scope:** a new global `settings.json` stored beside the existing global stores, loaded once
  on activation and written debounced on change. It is deliberately separate from the transient `ui-prefs.json`
  (pane width / open state / pinned session) because those are ephemeral view state while these are deliberate
  user choices. Load is tolerant: missing/corrupt file → defaults; each field is individually coerced/validated,
  unknown fields ignored, so a partial or older file still yields a complete settings object.
- **Settings model (new deep module):** a pure Settings type + `DEFAULT_SETTINGS` + tolerant load + save,
  mirroring the existing UI-prefs file module. Shape:
  - `confirmBeforeDeletingBookmark: boolean` (default true)
  - `doubleClickToRename: boolean` (default true)
  - `contentsPaneStartup: "open" | "closed" | "remember"` (default "remember")
  - `explainSections`: booleans for `whatYouAsked, whatCopilotDid, codeChanges, commandsRun, diagrams, why,
    turnByTurn` (all default true; `turnByTurn` is group-only)
  - `explainStyle`: `length ("short"|"medium"|"long")`, `register ("plain"|"balanced"|"technical")`,
    `focus ("recap"|"balanced"|"reasoning")` (all default the middle stop)
  - `accentIntensity: "subtle" | "default" | "vivid"` (default "default")
- **Explain instruction builder (new deep module):** a pure function `buildExplainInstructions(settings, mode)`
  where `mode` is single-turn or group. It returns the full instruction string that seeds the leading user
  message: the mode-appropriate lead-in, the "one-sentence summary + these sections" skeleton listing ONLY the
  enabled sections (with group-appropriate names such as "Net code changes"), plus dial lines derived from
  Length/Register/Focus. Group mode appends the Turn-by-turn instruction when enabled; single-turn mode ignores
  the group-only section. This replaces the two static instruction constants. The section toggles affect the
  instruction text only (which `###` sections the model is told to produce); the assembled context blocks
  (prompt, diffs, answer prose, commands) are unchanged, since the diagram source already travels inside the
  answer-markdown block.
- **Explain integration:** the existing context-assembly functions accept the instruction text as an injected
  option (defaulting to the current constants for backward compatibility). The host computes the instruction
  string from the current settings + mode when it runs an Explain, so section/dial choices take effect on the
  next generate/regenerate. Staleness/persistence of explanations is unchanged (an explanation generated under
  old settings is not retroactively invalidated; regenerating uses current settings).
- **Behavior wiring:**
  - *Confirm-before-delete* now reads from `settings.json` (the delete-confirmation gate consults settings
    instead of the VS Code configuration). The native `package.json` configuration contribution is removed.
  - *Double-click-to-rename* — the webview consults the setting; when off, the bookmark-name double-click does
    nothing special (text stays selectable) and rename remains available via the Contents-pane pencil. Other
    double-click gestures (collapse card, collapse explanation, switch session) are unaffected.
  - *Contents-pane startup* — when the companion opens, "open"/"closed" force the pane state; "remember" uses
    the persisted ui-prefs open state (today's behavior). In-session open/close still updates ui-prefs so
    "remember" continues to work.
- **Appearance wiring:** accent intensity maps to a body-level class that scales a small set of accent CSS
  custom properties (opacity multipliers on the ambient washes/tints only). The gold star and semantic colored
  borders do not derive from these variables, so they stay full-strength.
- **Settings page interaction:** live-apply + auto-save (debounced), no explicit Save/Cancel. A global "Restore
  defaults" button (with a confirmation) resets all settings. The page is grouped into Behavior, AI Explain, and
  Appearance sections and styled with the existing `--vscode-*` theming.
- **Message flow:** the host sends the current settings to the webview (with the render/prefs payloads); the
  webview posts a settings-changed message on each edit; the host validates, persists (debounced), applies
  side effects (e.g. rebuild so confirm/rename/accent reflect immediately), and echoes back. "Restore defaults"
  is one such change.

## Testing Decisions

- Good tests here verify **observable behavior through public interfaces**, not implementation details, using
  headless vitest with inline fixtures (no `vscode` import) — consistent with the existing deep-module tests.
- **Settings model** will be unit-tested like the existing UI-prefs file module: a missing/corrupt file yields
  full defaults; a partial file fills only the present valid fields and defaults the rest; invalid enum/boolean
  values fall back to their defaults; a round-trip (save then load) preserves values; unknown fields are ignored.
- **Explain instruction builder** will be unit-tested as the core new pure module: enabled sections appear in
  the instruction and disabled ones are absent; the always-on one-sentence summary is always present; each dial
  stop injects its expected phrasing and changing a dial changes the text; group mode includes the group-only
  Turn-by-turn section when enabled and uses group section naming, while single-turn mode omits the group-only
  section regardless of its toggle; an all-defaults settings object reproduces the current default instruction
  shape (guarding backward compatibility).
- Prior art: `src/host/uiPrefsFile` tests (tolerant load/coerce/round-trip) for the settings model, and
  `src/explain/buildExplainContext` / `buildRangeExplainContext` tests (assembled-text assertions) for the
  instruction builder.
- The webview settings page, gear, mode-swap, persistence side effects, accent CSS, and Explain integration are
  glue validated live in the Extension Development Host, per the established workflow.

## Out of Scope

- Per-explanation overrides (changing sections/dials right on the Explain card) — settings is the single source
  of truth for now; inline overrides are a possible fast-follow.
- A free-text "custom focus" box for Explain and a free-text style instruction — deferred power-user features.
- Accent hue selection (choosing a different color, not just intensity) — only intensity is in scope.
- A "default card state" (start expanded vs collapsed) setting — dropped from this version.
- Per-workspace settings — all settings are global.
- Syncing settings via VS Code Settings Sync (native-settings-only feature) — not applicable since we store our
  own file.
- Migrating an existing native `confirmBeforeDeletingBookmark` value — the native contribution is removed and the
  setting re-defaults to its safe value (confirm on).

## Further Notes

- **Build slices:** (1) AFK deep modules — the settings model and the Explain instruction builder, both
  TDD'd in isolation. (2) HITL — the settings page shell + gear + full-view mode + live-apply/auto-save/reset,
  plus wiring the simple behavior/appearance settings (confirm-delete source swap, double-click-rename gate,
  contents-pane startup, accent intensity). (3) HITL — wiring the Explain settings (sections + dials) into the
  real Explain path via the instruction builder, validated by generating explanations under different settings.
- **Why a separate settings.json:** keeps deliberate preferences apart from ephemeral view state, and produces a
  clean, shareable/inspectable artifact consistent with the project's "hand it to a manager" goal.
- **Dials vs. toggles:** the section toggles decide *what* an explanation contains; the three dials decide *how*
  it reads. They compose. The Focus dial lightly overlaps the "Why" section toggle (the toggle adds a discrete
  section; the dial tilts the whole explanation's emphasis) — intentional and complementary.
