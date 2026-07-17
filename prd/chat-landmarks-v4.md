# PRD — Chat LandMarks v4: "Turn Groups + Split-View ToC"

> Status: DESIGN LOCKED, not yet built. Design produced by a grill-me round (decisions **V4-Q1 … V4-Q17** in
> the session `plan.md`). Builds on the shipped v1 (conversation reader), v2 (code changes), and v3 (Explain),
> packaged at buildTag **V3-21** with **129 tests green**. v4 unifies two things we'd been treating separately:
> the parked **split-view** idea and a new **multi-turn analysis** feature. The grill collapsed them into ONE
> system — a left table-of-contents pane that is both the navigation surface and the place you create/open
> **groups** (saved spans of contiguous turns that behave like a "super-turn" with every feature a single turn
> already has). It adds **no new trust boundary**: group Explain uses the same `vscode.lm` path as v3.

## Problem Statement

With v1–v3, each individual turn is legible, diffable, and explainable — but a real Copilot session is 100–200
turns long, and the *unit of meaning* is rarely a single turn. A feature, a debugging effort, or a refactor
usually spans a **stretch of consecutive prompts**. Today I can only bookmark or Explain one turn at a time, so
to understand or revisit "the whole auth refactor" (turns 12–19) I have to open each turn, hold the thread in my
head, and mentally sum up the net code changes. There's also no fast way to *navigate* a long session — the only
overview is a bookmarks-only rail on the right, which doesn't show the shape of the whole conversation. I want to
see the whole session at a glance, jump anywhere, and select a contiguous stretch of turns and treat it as one
unit: name it, get one Explanation of what that whole stretch accomplished (in order), see the net set of files
it changed, and reflect those net changes in my editor — exactly the features I already have per turn, but over a
range I choose.

## Solution

Introduce **Turn Groups**, surfaced through a new **left-docked Table-of-Contents (ToC) pane** that replaces
today's right bookmarks rail.

- **One unified concept.** A bookmark becomes a *saved span of ≥1 contiguous turns*. A span of one turn is an
  ordinary bookmark (a star, exactly as today); a span of two or more is a **group**. There is no separate
  "group" entity — a group *is* a multi-turn bookmark, reusing the existing bookmark storage, naming, and
  persistence. Groups **may overlap** (like highlights over passages of text).
- **The ToC is the control center.** The left pane shows a "Saved" zone (your groups + bookmarks) on top and a
  full **all-turns list** below. The all-turns list is how you navigate (click a row to jump) and how you
  create groups (**shift-click a contiguous range**, then "Group these N turns").
- **The main transcript never changes shape.** It always shows individual turns and never collapses; groups are
  overlapping logical spans, not a partition of the stack.
- **Opening a group is a focus view.** Clicking a group in the ToC scopes the main pane to that range: a group
  **super-card header** (name + aggregate **Explain** + **net changed-files** + **show-in-editor**) with the
  member turns listed below, and a close control to return to the full conversation. One group at a time.
- **Every single-turn feature generalizes to the group**, computed over the range: Explain (a chronology-aware
  summary of the whole stretch), net code changes (the union of files, each *before-the-first-turn →
  after-the-last-turn*), and show-in-editor (reflecting that net).

Nothing leaves the existing Copilot trust boundary; group Explain streams through `vscode.lm` just like v3.

## User Stories

### Navigation & the ToC pane

1. As a user with a long session, I want a left pane that lists every turn in order, so that I can see the shape
   of the whole conversation at a glance.
2. As a user, I want to click any turn in the ToC and have the main conversation jump to and highlight it, so
   that I can navigate a 200-turn session quickly.
3. As a user, I want bookmarked turns and groups visually distinguished in the ToC, so that my saved spans stand
   out from ordinary turns.
4. As a user, I want the ToC's "Saved" zone at the top listing my groups and bookmarks, so that my important
   spans are one glance and one click away.
5. As a user, I want a "bookmarks only" filter in the ToC, so that I can hide the full turn list and see just my
   saved spans when I want a compact overview.
6. As a user, I want the ToC open by default the first time I open the companion, so that the new navigation and
   grouping surface is discoverable.
7. As a user, I want the ToC to remember whether I left it open or closed, so that it respects my preference on
   later opens.
8. As a user on a narrow panel, I want the ToC to overlay the conversation instead of squeezing it, so that both
   remain usable when there isn't room for side-by-side.
9. As a user, I want to resize the ToC pane, so that I can balance navigation against reading width.
10. As a user, I want the ToC to reflect new turns as the session grows, so that my overview stays current while
    I keep chatting in Copilot.
11. As a user, I want the ToC to filter in sync with the session search, so that navigation matches what I'm
    filtering for.

### Creating & managing groups

12. As a user, I want to shift-click a first and last turn in the ToC to select a contiguous range, so that I can
    define a group the way I select ranges everywhere else.
13. As a user, I want a "Group these N turns" action to appear once I've selected a range, so that grouping is an
    obvious next step.
14. As a user, I want to optionally name a group when I create it, so that I can label "the auth refactor."
15. As a user, I want an unnamed group to show a sensible default label like "Turns 12–19," so that it's still
    readable in the ToC.
16. As a user, I want creating a group to save it automatically (because it is a bookmark), so that I don't have
    to separately "save" it.
17. As a user, I want to rename a group later, so that I can refine its label as my understanding changes.
18. As a user, I want to ungroup (delete) a group without affecting the turns themselves, so that removing an
    overview never touches my actual conversation.
19. As a user, I want to create overlapping groups, so that I can, e.g., mark "feature X" (12–19) and a sub-effort
    "the tricky bug" (15–16) that share turns.
20. As a user, I want a single turn to still be bookmarkable with a star, so that the lightweight "mark one spot"
    workflow from before still works.
21. As a user, I want groups to persist across reloads and sessions, so that my organization of a session is
    durable.

### The group focus view

22. As a user, I want clicking a group to open a focus view scoped to its turns, so that I can concentrate on that
    stretch without the rest of the session.
23. As a user, I want the focus view to show a group header with the group's name and actions, so that the
    aggregate features are right at the top.
24. As a user, I want the member turns listed below the header in the focus view, so that I can still read and
    interact with each turn individually.
25. As a user, I want each member turn in the focus view to keep all its own features (its Explain, its
    changed-files, expand/collapse), so that nothing is lost by viewing them inside a group.
26. As a user, I want a clear "close / back to full conversation" control, so that I can leave the focus view
    easily.
27. As a user, I want only one group focus view open at a time, so that the experience stays simple and
    unambiguous even with overlapping groups.

### Group Explain

28. As a user, I want an "Explain" action on a group, so that I get one summary of what the whole stretch
    accomplished.
29. As a user, I want the group explanation to follow the same sectioned format as a single-turn Explain, so that
    it's predictable and skimmable.
30. As a user, I want the group explanation to convey what happened in order (chronology-aware) while summarizing
    the overall accomplishment, so that I understand both the arc and the outcome.
31. As a user, I want the group explanation to stream live with the same controls as single-turn Explain
    (Stop / Regenerate / Copy), so that the experience is consistent.
32. As a user, I want a group explanation to be saved and reappear instantly when I reopen the group, so that I
    don't pay for it twice.
33. As a user, I want a group explanation marked "out of date" when any member turn changed or the group's range
    changed, so that I know when to regenerate.
34. As a user, I want group Explain to work even for a large stretch, so that a big range doesn't simply fail —
    it should fit the model's budget gracefully.
35. As a user, I want calm inline errors if a group explanation can't be generated, so that failures are
    understandable and retryable, exactly like single-turn Explain.

### Group code changes & show-in-editor

36. As a user, I want a group's changed-files to show the net set of files the whole stretch touched, so that I
    see the overall footprint rather than a per-turn pile.
37. As a user, I want each net file entry to represent the state before the first turn versus after the last turn
    of the range, so that it reads as "what this stretch did to this file."
38. As a user, I want to open a full before/after diff for a net file entry, so that I can inspect the group's
    total change to that file.
39. As a user, I want "show in editor" on a group to reflect the net changes across the range in my open files,
    so that I can review the whole stretch's effect the way I review a single turn's.
40. As a user, I want to see per-turn changes by expanding the member turns, so that I can drill from the net
    footprint down to how it happened.
41. As a user, I want files that were created and later deleted within the range handled sensibly in the net view,
    so that the aggregate isn't misleading.

### Consistency & safety

42. As a user, I want group Explain to use the same Copilot/`vscode.lm` path as single-turn Explain, so that no
    new data leaves my existing trust boundary.
43. As a user, I want the transcript reading experience unchanged when I'm not using groups, so that v4 doesn't
    disrupt my normal flow.
44. As a user, I want the extension to stay responsive when I open the ToC on a large session, so that the new
    overview doesn't reintroduce latency.

## Implementation Decisions

### Data model & storage

- **Unify groups with bookmarks.** A `Bookmark` already carries `startRequestId`/`endRequestId`; today the UI
  always sets them equal. v4 uses the range for real: a bookmark with `start === end` is a single-turn bookmark;
  `start !== end` is a group. No new store, no `groups.json` — everything persists in the existing
  `bookmarks.json` via `BookmarkStore`.
- **`BookmarkStore` generalizes from single-id to range.** Its `add`/`get`/`remove`/`rename` operations gain
  range-aware variants (identify a bookmark by `sessionId + startRequestId + endRequestId`). New query helpers:
  which saved spans exist for a session, and which contain a given turn (for future indicators / membership).
  Overlap is permitted, so there is no disjointness constraint; single-turn `add` remains backward-compatible.
- **`ExplainStore` generalizes its key from a single `requestId` to a range** (`sessionId + startRequestId +
  endRequestId`). A single-turn explanation is simply a range of size one, preserving all existing behavior. The
  persisted `explanations.json` gains the range identity; existing single-turn records remain valid (their range
  is start === end).
- **Group staleness** is a combined fingerprint over the member turns, extending v3's `fingerprintTurn` (which
  digests prompt + answer text and deliberately excludes file/disk drift). A new `fingerprintRange` composes the
  members' fingerprints plus the ordered member ids, so a group explanation is stale when any member's recorded
  content changes OR the membership/range changes — but not when post-turn file edits drift on disk.

### New pure/deep modules

- **`aggregateRangeChanges` (net changes over a range).** Input: the ordered members' per-turn `FileChange[]`
  (each with `before`/`after`/`kind`/`path`/`basename`). Output: the union of files touched anywhere in the
  range, each collapsed to a single net change whose `before` is the `before` of the first member that touched
  the file and whose `after` is the `after` of the last member that touched it. Handles created-then-deleted and
  deleted-then-recreated within the range so the net `kind` (created/modified/deleted/renamed) is correct. This
  is the group analogue of a single turn's `changesFor`, and it feeds both the group changed-files panel and
  group show-in-editor (which reuses the existing decoration/diff machinery on the net result).
- **`turnGroups` / `groupRange`.** Pure helpers over an ordered list of a session's turn ids: resolve the member
  ids for a `[startId, endId]` range, compute a default label ("Turns X–Y" using 1-based positions), detect
  whether two ranges overlap, and report which saved spans contain a given turn id.
- **`rangeSelect`.** Given an ordered turn-id list, a selection anchor, and a shift-target, return the contiguous
  selected id range. Drives the ToC shift-click gesture without leaking DOM concerns into logic.
- **`fingerprintRange`.** Combine member `fingerprintTurn` values + ordered member ids into one stable digest.

### Extended modules

- **`buildExplainContext` → range-capable.** Accept N ordered turns plus the range's *net* diffs, assemble a
  chronology-preserving context (members in order, each contributing prompt + answer prose + action counts, then
  the net code changes), and priority-fit to the token budget with the existing drop-lowest-first strategy. The
  instruction template gains a range variant: same sectioned skeleton (one-sentence summary → What you were
  working on → What Copilot did → Net code changes → Commands run → Why), written to convey the ordered
  progression while summarizing the overall accomplishment. A **map-reduce fallback interface** is defined (per-
  turn summaries → synthesis, able to reuse cached per-turn explanations) for ranges that cannot fit even after
  trimming; its implementation may land in a later slice, with concatenate + budget-fit as the v4.0 default.
- **ToC view-model.** A pure function builds the ToC from a `Session` + the session's bookmarks: the "Saved" zone
  entries (each group/bookmark with label, range, member count, changed-file count) and the all-turns rows (id,
  number, prompt snippet, bookmarked/group-membership flags, changed-code flag). Extends the existing
  `viewModel` layer rather than introducing a parallel one.

### Webview & host glue (validated live, not unit-tested)

- **Left ToC pane** replaces the right bookmarks rail. It reuses the existing rail layout machinery
  (`applyLayout`, `sideBySideFits`, `overlay`, the splitter, and the `railWidth`/`railOpen` ui-prefs, renamed/re-
  purposed as needed) but docks on the left, defaults open on first run, and persists open/closed + width.
- **Grouping interaction** lives in the ToC: single-click jumps; shift-click extends a contiguous selection;
  a contextual "Group these N turns" action creates the multi-turn bookmark (reusing the bookmark-name input).
- **Group focus view** scopes the main pane by filtering the turn stack to the group's members and rendering a
  group super-card header above them (name, aggregate Explain section reusing the v3 Explain UI, net changed-
  files panel reusing the v2 code-changes UI, show-in-editor reusing the reflection wiring), plus a close/back
  control. One focus view at a time.
- **Host message wiring** adds create-group, open-group, close-group, and group-Explain messages, mirroring the
  existing single-turn Explain and code-changes message handlers, keyed by range.

### Explicitly reused (no new trust boundary, no new dependencies)

- Group Explain streams via `vscode.lm` exactly as v3 (broad model selection, `countTokens` budget, streamed
  `response.text`, cancellation-keeps-partial, `LanguageModelError` → calm inline state).
- Net show-in-editor reuses the v2 editor decorations and native before/after diff docs.
- Persistence reuses the debounced write-through to `bookmarks.json` and `explanations.json`.

## Testing Decisions

- **What makes a good test (unchanged from v1–v3):** exercise a module's public interface and assert on
  observable behavior, not internal structure. Pure modules are tested headlessly with vitest and inline
  fixtures; glue (webview rendering, host wiring, the `vscode.lm` calls) is validated by hand in the Extension
  Development Host, because it cannot be exercised headlessly.
- **Modules to unit-test (all pure deep modules):**
  - `aggregateRangeChanges` — net union across a range; first-touch `before` / last-touch `after`; created-then-
    deleted and deleted-then-recreated collapse to the correct net kind; a file touched once passes through
    unchanged; empty range yields nothing.
  - `turnGroups` / `groupRange` — member resolution for a range; default "Turns X–Y" label; overlap detection
    (overlapping, adjacent, disjoint, nested); membership queries.
  - `rangeSelect` — anchor + shift-target on an ordered list yields the contiguous range regardless of click
    order (target before or after anchor); single selection; out-of-list guards.
  - `fingerprintRange` — stable for identical members; changes when any member's content changes; changes when
    the member set/range changes; unaffected by member file drift (inherits `fingerprintTurn`'s exclusion).
  - `buildExplainContext` (range mode) — members appear in order; net diffs included; over-budget drops lowest-
    priority content first while keeping the instruction + prompts; single-turn behavior preserved (a range of
    one equals the v3 result).
  - `ExplainStore` (range key) — set/get/has/remove by range; a single-turn range still round-trips; regenerate
    upserts; hydrate from persisted range records.
  - `BookmarkStore` (range) — add/get/remove/rename by range; overlap allowed (two overlapping spans coexist);
    single-turn add unchanged; membership/`containing` queries.
  - ToC view-model — given a session + bookmarks, produces the expected "Saved" entries and all-turns rows,
    including bookmarked/group flags and default labels.
- **Prior art:** `buildExplainContext.test.ts`, `ExplainStore.test.ts`, `mapLmError.test.ts`,
  `fingerprintTurn.test.ts`, `BookmarkStore.test.ts`, `parseSessionMeta.test.ts` — same style (vitest, inline
  fixtures, behavior-level assertions). The build/verify loop is unchanged: `tsc --noEmit`, `vitest run`,
  esbuild production bundle, `vsce package`, buildTag bump, HITL confirmation in the Extension Development Host.

## Out of Scope

- **Edit-range on an existing group** (adjusting start/end after creation). v4.0 = create / name / rename /
  delete; a wrong range is fixed by delete + recreate. Range-editing is a later iteration.
- **Group-membership indicators (chips) on cards in the main transcript.** The main stack stays clean in v4.0;
  groups are discovered and opened only from the ToC. Revisit if the reading-time cue is missed.
- **Configurable group-Explain format** (e.g., a narrative-arc variant). v4.0 ships the sectioned, chronology-
  aware format; configurability is noted for the future.
- **Map-reduce group Explain as the default.** Concatenate + budget-fit is the v4.0 path; the map-reduce
  fallback (and reusing cached per-turn explanations as inputs) is defined as an interface and may be implemented
  in a later slice.
- **Cross-session grouping / a global library of groups**, interactive follow-up threads on a group, and any
  export/share of group explanations.
- **Non-contiguous groups** (arbitrary multi-select). Groups are always contiguous ranges.

## Further Notes

- **Why the two features merged.** Multi-turn analysis needs a conflict-free surface to select contiguous ranges;
  the main card stack's single-click-opens gesture can't host range-selection cleanly. A compact list can. So the
  split-view ToC *is* the selection surface, which is exactly why the parked split-view idea and the multi-turn
  feature became one system. The parked split-view note in `plan.md` is now subsumed here.
- **Why overlap forced a design pivot.** Allowing overlapping groups is incompatible with physically collapsing
  the transcript into super-cards (a turn in two groups can't collapse into two cards). Resolution: the
  transcript never collapses; a group's "collapsing super-card" (from V4-Q2) is realized as the *focus view*
  opened from the ToC, not as an inline collapse. This keeps the main reading experience stable and makes overlap
  a non-issue (one focus view at a time).
- **Suggested build slices (each independently shippable + testable):**
  1. **ToC pane** — left-docked all-turns list + navigation, absorbing the bookmarks rail (view-model +
     `rangeSelect` tested; pane glue live). No grouping yet.
  2. **Grouping** — shift-select + "Group these N turns" + the "Saved" zone, on the range-generalized
     `BookmarkStore` (`turnGroups`/`groupRange` tested; interaction live).
  3. **Group focus view + aggregate features** — the focus view, net changed-files + show-in-editor
     (`aggregateRangeChanges` tested), and group Explain (range-mode `buildExplainContext`, range-keyed
     `ExplainStore`, `fingerprintRange` tested; streaming glue live).
- **Backward compatibility.** Existing single-turn bookmarks and single-turn explanations remain valid without
  migration: they are simply ranges of size one under the generalized stores.
- The user may add group-only metadata beyond what a bookmark stores if a need surfaces during hands-on use;
  the schema is intentionally the bookmark schema for now.
