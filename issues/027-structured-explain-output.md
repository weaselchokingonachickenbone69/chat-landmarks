## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The **structured output** shape: a **one-sentence lead summary** followed by **fixed labeled sections** —
*What you asked / What Copilot did / Code changes / Commands run / Why (outcome)* — with sections that don't
apply **auto-omitted**. This is driven by the **prompt template** (the leading User-message instructions) and
rendered through the existing markdown renderer/sanitizer/enricher so it looks native.

Builds on the walking skeleton (025) and the full context builder (026): the builder supplies the bounded
context; this slice supplies the instruction template that shapes the model's response and the rendering that
displays it cleanly (headings, bullets, code).

Because the LM API has no system message, the instructions ride in the leading User message: produce the
one-sentence summary, then the fixed sections, omit empty sections, and **explain only from the provided
context without inventing details**.

See PRD → Implementation Decisions (Output surface and structure; Prompt design) and Testing Decisions.

## Acceptance criteria

- [ ] A generated explanation leads with a one-sentence summary, followed by the fixed sections in a consistent order.
- [ ] Sections that don't apply are omitted (a pure-conversation turn shows no "Code changes" or "Commands run" heading).
- [ ] The instruction template tells the model to explain only from the provided context and not invent details.
- [ ] The streamed output settles into cleanly rendered markdown (headings, bullets, syntax-highlighted code) via the existing renderer.
- [ ] Rendering matches the current VS Code theme, consistent with the rest of the companion.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/025-explain-walking-skeleton.md`
- Blocked by `issues/026-explain-context-builder.md`

## User stories addressed

- User story 121
- User story 122
- User story 123
- User story 124
- User story 125
- User story 128
