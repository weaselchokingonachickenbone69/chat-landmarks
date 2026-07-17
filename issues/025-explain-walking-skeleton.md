## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The v3 walking skeleton (tracer bullet) **and the de-risking step for the whole LM integration**: an
end-to-end path where clicking **✨ Explain** on an expanded turn calls a language model through VS Code's
Language Model API and **streams a plain-language explanation live** into a collapsible section at the top of
that turn's card.

This slice is **HITL** because the LM API cannot be exercised headlessly — it needs a live Extension
Development Host with Copilot present. Completing it means the user confirms in the dev host that Explain
actually talks to a model and streams.

Scope of this slice (keep it thin — richer structure, persistence, controls, and errors are later slices):
- An **Explain** button on the expanded turn card that triggers generation.
- A **minimal `ExplainContextBuilder`** that assembles a `LanguageModelChatMessage[]` from at least the
  prompt + the answer text (full diff/terminal/token-budget logic arrives in issue 026).
- The **LM streaming runner**: `vscode.lm.selectChatModels()` (broad selector) → `model.sendRequest()` →
  consume the token stream; rely on VS Code's built-in one-time consent.
- Inline rendering: a shimmer/"explaining…" indicator until the first token, progressive text as tokens
  arrive, and a **final markdown + enrich pass** on completion (reusing the existing renderer/sanitizer).
- A **basic "unavailable" degrade** when no model is available or consent is declined (fuller error mapping
  is issue 030).

See PRD → Implementation Decisions (Provider/consent; Output surface; Streaming; Modules) and Further Notes
(feasibility: `vscode.lm` present at engine `^1.90`; no system messages — instructions in a leading User
message).

## Acceptance criteria

- [ ] An "Explain" control appears on an expanded turn and, when clicked, streams a generated explanation into an inline section at the top of that card.
- [ ] The call goes only through `vscode.lm` (no API keys, no other network); the first run surfaces VS Code's built-in consent.
- [ ] Text streams progressively with an "explaining…" indicator before the first token, then settles into rendered markdown on completion.
- [ ] Instructions are sent in a leading User message (no system message), asking the model to explain the provided turn.
- [ ] When no language model is available (or consent declined), the section shows a calm "Language model unavailable — Explain needs Copilot access" state instead of erroring.
- [ ] Verified live in the Extension Development Host: clicking Explain on a real turn produces a streamed explanation. (HITL)
- [ ] All 103 existing tests remain green.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 118
- User story 119
- User story 120
- User story 121
- User story 126
- User story 127
- User story 128
- User story 137
- User story 141
- User story 142
- User story 143
- User story 148
