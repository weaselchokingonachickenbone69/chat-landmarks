# PRD — Chat LandMarks v3: "Explain"

> Status: DESIGN LOCKED, not yet built. Design produced by a grill-me round (decisions **V3-Q1 … V3-Q11** in
> the session `plan.md`). Builds on the shipped v1 (conversation reader) and v2 (code changes), which are
> packaged at buildTag V2-9 with 103 tests green. v3 is the FIRST stage that calls a language model; it does
> so **only** through VS Code's Language Model API (`vscode.lm`) — the user's existing Copilot trust
> boundary. Later stages (v4 ranges/multi-select, cross-session library, interactive follow-up threads)
> remain Out of Scope.

## Problem Statement

Even with v1 (a legible, navigable conversation) and v2 (the exact diff each prompt caused), understanding a
past agentic turn still takes real effort. A single prompt can produce a long streamed answer, a pile of
tool actions, edits across several files, and terminal commands — and to understand "what did this prompt
actually accomplish, and why," I have to read all of it and reconstruct the story in my head. When I revisit
a session days later, or when I want to show my manager what happened, I don't want to re-read a wall of
model output and diffs; I want a a short, trustworthy explanation of what that prompt asked for, what
Copilot did about it, what changed in my code, what commands ran, and why — without leaving the companion
and without sending anything outside my existing Copilot trust boundary.

## Solution

Chat LandMarks v3 adds an **"Explain"** action to every turn. When I expand a turn and click **✨ Explain**, the
companion assembles a bounded summary of everything about that turn — the prompt, Copilot's answer, the
reconstructed code changes, and any terminal commands — and asks a language model (via VS Code's own Language
Model API, using my existing Copilot access) to explain it. The explanation **streams live** into a
collapsible section at the **top** of the expanded card, so I read the orientation before the raw answer. It
leads with a **one-sentence summary** and then fixed, scannable sections — **What you asked / What Copilot
did / Code changes / Commands run / Why** — with sections that don't apply simply omitted (a pure-chat turn
just shows what I asked, what Copilot did, and why).

Because a completed turn never changes, an explanation is **generated once and cached** to a local file, so
reopening the session shows it instantly; a **↻ Regenerate** gives me a fresh take, **⧉ Copy** lets me paste
it into a PR description or share it, and **Stop** cancels a long generation while keeping whatever streamed
so far. Everything stays **local and within Copilot's boundary**: no API keys, no separate network calls,
nothing auto-shared. If I don't have Copilot access or decline the one-time consent, Explain degrades
calmly to an "unavailable" hint rather than erroring, and every failure (busy, blocked, network) shows a
calm inline message with Retry.

## User Stories

118. As a developer, I want an "Explain" button on every expanded turn, so that I can get a plain-language summary of what that turn did without re-reading everything.
119. As a developer, I want the Explain button in a consistent place (a top action row) on every turn, so that I always know where to find it regardless of whether the turn changed code.
120. As a developer, I want the explanation to appear at the top of the expanded card, so that I get oriented before reading the raw answer.
121. As a developer, I want the explanation to lead with a one-sentence summary, so that a single glance tells me what the turn accomplished.
122. As a developer, I want the explanation organized into fixed sections (what I asked, what Copilot did, code changes, commands run, why), so that I always know where to look for each kind of information.
123. As a developer, I want sections that don't apply to be omitted, so that a simple conversational turn doesn't show empty "Code changes" or "Commands run" headings.
124. As a developer, I want the explanation to cover the code changes the turn made, so that I understand the effect on my codebase, not just the conversation.
125. As a developer, I want the explanation to cover terminal commands the turn ran, so that I understand what was executed on my behalf.
126. As a developer, I want the explanation to stream in live, so that it feels responsive and I can start reading immediately.
127. As a developer, I want a subtle "explaining…" indicator until the first text arrives, so that I know it's working.
128. As a developer, I want the streamed text to settle into cleanly rendered markdown (headings, bullets, code) when it finishes, so that it's as readable as Copilot's own output.
129. As a developer, I want to stop a long explanation mid-stream, so that I don't have to wait for output I no longer need.
130. As a developer, I want a stopped explanation to keep the text it already produced, so that partial value isn't thrown away.
131. As a developer, I want to regenerate an explanation, so that I can get a fresh take if the first wasn't useful.
132. As a developer, I want to copy an explanation, so that I can paste it into a pull request description or share it with a teammate.
133. As a developer, I want an explanation to be generated only once and then remembered, so that reopening the session shows it instantly and doesn't waste my Copilot quota.
134. As a developer, I want my explanations stored separately from my bookmarks, so that my shareable bookmarks file stays small and my explanations stay local.
135. As a developer, I want explanations to be local-only by default, so that potentially long, model-specific text isn't shared unless I choose to.
136. As a developer, I want the Explain button disabled on a turn that's still being written by Copilot, so that I don't get an explanation of half-finished work.
137. As a developer, I want Explain to work on any completed turn, including old ones, so that I can make sense of a session's history at any time.
138. As a developer, I want the explanation to be based only on what actually happened in that turn, so that it doesn't invent details that weren't there.
139. As a developer, I want big turns (long answers, large diffs) to still be explainable, so that the feature works on exactly the complex turns that most need explaining.
140. As a developer, I want the explanation to note when it was based on a trimmed/representative slice of a very large change, so that I know it's a summary and not exhaustive.
141. As a developer, I want Explain to use only my existing Copilot language-model access, so that no API keys or separate network calls are involved and it stays within my trust boundary.
142. As a developer, I want a one-time, VS Code-native consent the first time Explain runs, so that I'm in control of letting the extension use a language model.
143. As a developer, I want a calm "language model unavailable" message if I don't have Copilot access or decline consent, so that the feature never looks broken.
144. As a developer, I want a calm "the model is busy, try again" message when I'm rate-limited or over quota, so that I know it's worth retrying later.
145. As a developer, I want a calm message if the model declines to explain a turn, so that a safety refusal doesn't look like a crash.
146. As a developer, I want a generic "couldn't generate — retry" message for unexpected failures, so that transient errors are recoverable inline.
147. As a developer, I want all Explain errors to stay inside the turn's section (never as pop-up notifications), so that they don't disrupt the rest of my view.
148. As a developer, I want the explanation rendered in my current VS Code theme, so that it looks native like the rest of the companion.
149. As a developer, I want the collapsed table-of-contents to stay exactly as it is (my raw prompts), so that generating explanations doesn't change how I scan the session.
150. As a developer, I want the whole feature to be read-only with respect to Copilot's and my data, so that it can never corrupt anything.

## Implementation Decisions

### Provider, consent, and privacy (V3-Q1, privacy contract)

- Explain uses **VS Code's Language Model API** (`vscode.lm.selectChatModels()` → `model.sendRequest()`),
  with a **broad selector** that prefers a capable model family and gracefully accepts whatever the user has
  available. There is **no model picker** in v3 and **no user-supplied API keys**.
- The first request triggers VS Code's **built-in, one-time consent**; the extension never sees or stores
  credentials, and requests count against the user's own Copilot quota.
- If no model is available or consent is declined, Explain shows a calm **"Language model unavailable —
  Explain needs Copilot access"** state (no Retry — it's not a transient failure).
- v3 performs **no network I/O of its own and emits no telemetry**; it reads local data and the LM boundary
  only, and writes only a local explanations cache. Nothing is auto-shared.

### Output surface and structure (V3-Q2, V3-Q3, V3-Q7)

- The explanation renders **inline**, as a collapsible section at the **top of the expanded turn card**
  (above the code-changes block and the answer). This **reverses the earlier "separate reusable panel" idea
  (v1 decision #22)** in favor of the v2 self-contained in-card model.
- A consistent **top action row** on every expanded card holds the **Explain** control; the Explain and
  code-changes controls share this one toolbar. Explain appears on **all** turns; the code-changes block only
  on code-changing turns.
- Output = a **one-sentence lead summary** followed by **fixed labeled sections**: *What you asked / What
  Copilot did / Code changes / Commands run / Why (outcome)*. Sections **auto-omit** when empty. Rendered as
  markdown through the existing renderer/sanitizer/enricher.

### Context assembly (V3-Q4) — the deep module

- A **bounded, diff-based payload** is assembled within a **token budget**, using the model's
  `countTokens()` to fit precisely. Recipe, assembled in **priority order** and truncated when the budget is
  reached (noting what was trimmed):
  1. the **full prompt** (always small);
  2. **code changes** as **compact unified diffs** (reusing v2's diff builder), **capped per file** (a
     representative slice of a huge rewrite, not the whole file);
  3. the **answer** prose and reasoning, with tool/file-action noise **collapsed to counts** ("read 10
     files, edited 5") and long prose truncated with a marker;
  4. **terminal commands** run (command lines plus short output snippets), capped.
- The builder emits a **`LanguageModelChatMessage[]`** (see thread-ready seam below), not a raw string.

### Prompt design

- Because the LM API **does not support system messages**, instructions are carried in a leading **User**
  message: produce the one-sentence summary + fixed sections, omit empty sections, and **explain only from
  the provided context without inventing details**. Assistant messages are reserved for future follow-up
  history.

### Streaming and controls (V3-Q5, V3-Q8)

- The response **streams live** into the section: a shimmer/"explaining…" indicator until the first token,
  progressive text as tokens arrive, and a **final markdown + syntax-highlight + math enrich pass** on
  completion (to avoid half-parsed code fences mid-stream).
- While streaming, the control is **Stop** (via the API `CancellationToken`); stopping **keeps the partial
  text** with a "stopped" note. After completion, a footer offers **↻ Regenerate** and **⧉ Copy**.
- Explain is **disabled on a still-in-progress turn** (the one Copilot is currently writing), with a "wait
  for this turn to finish" tooltip. Turn-completion is determined the same way v1/v2 already detect it.

### Persistence (V3-Q6) — the second deep module

- Explanations **persist** in a **separate local `explanations.json`** in the extension's global storage
  (the same durable location as bookmarks, but a distinct file so the shareable bookmarks file stays lean),
  keyed by **`sessionId + requestId`**. On reopen/reload a cached explanation shows **instantly**;
  **Regenerate** overwrites it. Writes are **debounced**, mirroring the bookmark store.
- Because completed turns are **immutable**, a cached explanation never needs invalidation.

### Error handling (V3-Q9)

- Failures are mapped from the typed **`LanguageModelError`** to **calm inline** messages, each inside the
  turn's Explain section, never as toasts: *unavailable/consent* (hint, no Retry), *quota/busy* (Retry),
  *blocked by safety filter* (no Retry), *generic/network* (Retry), *user-stopped* (keep partial). Never a
  thrown error or an empty dead box.

### Thread-ready seam (V3-Q11)

- Internals are shaped so a **future interactive follow-up thread** ("keep asking about this prompt") bolts
  on cleanly: the context builder already emits `LanguageModelChatMessage[]` (the seed a thread would
  continue from), and the storage schema generalizes from `{requestId → explanation string}` to
  `{requestId → messages[]}` later. **No follow-up UI is built in v3.**

### Modules

- **ExplainContextBuilder** (deep, pure) — input: a turn's internal model (prompt, answer segments, the
  turn's `FileChange[]`, terminal data) + a token budget + a `countTokens` function; output: a bounded
  `LanguageModelChatMessage[]`. Encapsulates diff capping, noise-collapsing, priority-order truncation, and
  trim notes. Highest-value test target.
- **ExplainStore** (deep, testable; mirrors the Bookmark Store) — `explanations.json` persistence keyed by
  session + request id: get / set / remove(regenerate) / has, with debounced write-through.
- **Prompt template** (data) — the leading User-message instructions.
- **LM streaming runner** (shallow glue) — `selectChatModels`, `sendRequest`, stream consumption,
  `CancellationToken`, and `LanguageModelError` → inline-state mapping.
- **Webview Explain UI** (shallow glue) — the top action-row button, the inline section, incremental stream
  rendering, Stop/Regenerate/Copy, error/disabled states.

## Testing Decisions

**What makes a good test here (unchanged from v1/v2):** exercise **external behavior through a module's
public interface**, asserting on stable outputs, never on private helpers or exact DOM. The risky logic
lives in **pure, deep modules** testable with no VS Code host and no network.

**Modules committed to tests in v3:**
1. **ExplainContextBuilder** — the primary target, tested with a **fake `countTokens`** (e.g. word/char
   count) and representative inputs. Assertions: the assembled messages **stay within the token budget**;
   the **prompt is always included**; **diffs are capped** and huge changes produce a trim note; **empty
   inputs omit their sections** (a no-code, no-command turn yields a compact payload); **priority order** is
   respected (prompt survives truncation, low-priority commands drop first); output is a well-formed
   `LanguageModelChatMessage[]`. This mirrors v2's pure-function tests and v1's golden-style parser tests.
2. **ExplainStore** — tested against a temp/global directory like the Bookmark Store: set/get/has/remove,
   correct keying by session + request id, and a **persistence round-trip** (write then reload yields the
   same explanation). Debounced writes verified by observable end state, not timing internals.

**Not unit-tested in v3 (by decision):** the **LM streaming runner** and the **webview Explain UI**. The LM
call cannot be exercised headlessly (it needs a live Extension Development Host with Copilot), and the UI is
shallow/changes often — both are validated manually in the dev host, consistent with v1/v2. **The
walking-skeleton issue is therefore the de-risking step for the LM integration**, replacing the headless
data spike used in v2 (which isn't possible for a live model API).

**Regression guard:** all 103 existing tests must stay green; v3 adds modules and a top action row without
changing parsing, response mapping, code-timeline reconstruction, bookmarking, filtering, or rendering.

## Out of Scope

- **Interactive follow-up threads** — continuing a conversation with the model about a turn. v3 is a
  **static one-shot** summary; the internals are shaped for this future, but no thread UI is built.
- **A model picker or model configuration** — v3 uses a default broad selector; choosing a specific model is
  a later refinement.
- **User-supplied external API keys / non-Copilot providers** — explicitly rejected (breaks the privacy
  contract).
- **Promoting the one-sentence summary onto collapsed cards** (an AI-summarized table of contents) — a
  deliberate future follow-up; v3 keeps the summary inline-only and leaves the collapsed TOC as raw prompts.
- **v4 — ranges / multi-select** — a collective Explain over a contiguous range of turns.
- **Exporting/sharing explanations** or a cross-session explanations library.
- **Auto-explaining** turns without an explicit click, or streaming token-by-token persistence.
- **Any write to Copilot's data**, telemetry, or network calls beyond the VS Code LM boundary.

## Further Notes

- **North star (continued):** make the agentic process **legible**. v1 made the *conversation* legible; v2
  fused each turn with the *exact diff it caused*; v3 adds the ***why*** — a trustworthy plain-language
  account of what a prompt accomplished and how. This is the first stage where AI helps *interpret* the
  session rather than just render it.
- **Feasibility confirmed (not spiked — can't be, headlessly):** the required API surface is present in the
  project's `@types/vscode` (`lm.selectChatModels`, streaming `sendRequest`, `countTokens`,
  `LanguageModelError`, `LanguageModelChatMessage.User/Assistant`). Stable `vscode.lm` shipped in VS Code
  1.90, which the manifest already targets (`engines.vscode: ^1.90.0`) — **no engine bump required**. The LM
  API **does not support system messages**, so instructions ride in a leading User message.
- **Trust posture:** this is the same API Copilot Chat itself uses, so a user/manager already comfortable
  with Copilot incurs **no new trust surface** — no keys, no third-party endpoints, requests on their own
  Copilot quota, and a VS Code-native consent gate.
- **Quota respect:** persistence-by-default means re-opening a session never re-spends quota on identical
  output; only an explicit Regenerate does.
- The full decision log (V3-Q1 … V3-Q11 with rationale) and the module decomposition live in the session
  `plan.md`.
