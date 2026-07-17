## Parent PRD

`prd/chat-landmarks-v3.md`

## What to build

The **ExplainContextBuilder** — the deep, pure, unit-tested module that assembles a **bounded, diff-based
payload** for the model within a **token budget**. This is the highest-value v3 test target and can be built
in parallel with the walking skeleton.

Interface (roughly): given a turn's internal model (prompt, answer segments, the turn's `FileChange[]`,
terminal command data), a token budget, and a `countTokens` function, produce a `LanguageModelChatMessage[]`
that fits the budget. Encapsulates:

- **Priority-order assembly** (prompt → compact code diffs → answer prose → terminal commands), truncating
  from the lowest priority when the budget is reached and **noting what was trimmed**.
- **Code changes as compact unified diffs** (reusing v2's diff builder), **capped per file** so a huge
  rewrite becomes a representative slice, not the whole file.
- **Answer noise collapsed to counts** ("read 10 files, edited 5") with long prose truncated by a marker.
- **Terminal commands** (command lines + short output snippets), capped.
- Emitting a **`LanguageModelChatMessage[]`** (leading User message with instructions/context), which is
  also the thread-ready seam for future follow-up.

This slice replaces the walking skeleton's minimal builder. See PRD → Implementation Decisions (Context
assembly; Prompt design; Thread-ready seam) and Testing Decisions (module 1).

## Acceptance criteria

- [ ] Given a turn plus a fake `countTokens`, the builder returns a `LanguageModelChatMessage[]` whose total stays within the supplied token budget.
- [ ] The prompt is always included and survives truncation; lowest-priority content (terminal commands) is dropped first when over budget.
- [ ] Code changes are included as compact unified diffs, capped per file; an oversized change produces a trim/"representative slice" note.
- [ ] A turn with no code changes and no commands omits those parts and yields a compact payload (no empty scaffolding).
- [ ] Tool/file-action noise in the answer is collapsed to counts rather than sent verbatim.
- [ ] All behavior is covered by unit tests using a fake token counter (no VS Code host, no network).
- [ ] All existing tests remain green.

## Blocked by

None - can start immediately.

## User stories addressed

- User story 122
- User story 123
- User story 124
- User story 125
- User story 138
- User story 139
- User story 140
