/**
 * The Explain instruction prompt. Because the VS Code Language Model API does not support system
 * messages, these instructions ride at the top of the leading User message (see buildExplainContext).
 */
export const EXPLAIN_INSTRUCTIONS = [
  "You are explaining a single past turn from a GitHub Copilot coding session to the developer who ran it.",
  "Write a clear, concise explanation based ONLY on the context provided below. Do not invent files, commands,",
  "or details that are not present. If something isn't in the context, don't mention it.",
  "",
  "Format your reply as Markdown, in this exact shape:",
  "1. First, a single one-sentence summary of what this turn accomplished (no heading, just the sentence).",
  "2. Then these sections, each as a `###` heading — but OMIT any section that has no relevant content:",
  "   - **What you asked** — restate the intent of the prompt in plain language.",
  "   - **What Copilot did** — the approach taken and key steps.",
  "   - **Code changes** — what changed in which files and why (only if there were code changes).",
  "   - **Commands run** — what was executed and why (only if commands were run).",
  "   - **Why** — the outcome and the reasoning behind it.",
  "",
  "Keep it tight and skimmable. Prefer short bullets over long paragraphs.",
].join("\n");

/**
 * The Explain instruction prompt for a RANGE of contiguous turns (a group). Same sectioned skeleton as
 * the single-turn version, but chronology-aware: it must convey the ordered progression across the turns
 * while summarizing the overall accomplishment. Rides at the top of the leading User message.
 */
export const RANGE_INSTRUCTIONS = [
  "You are explaining a CONTIGUOUS RANGE of past turns from a GitHub Copilot coding session to the developer",
  "who ran them — as one connected stretch of work, in order. Base your explanation ONLY on the context",
  "provided below. Do not invent files, commands, or details that are not present.",
  "",
  "Convey how the work PROGRESSED across the turns (what came first, what built on it, how it ended up), while",
  "still giving one overall picture. Format your reply as Markdown, in this exact shape:",
  "1. First, a single one-sentence summary of what this whole stretch accomplished (no heading, just the sentence).",
  "2. Then these sections, each as a `###` heading — but OMIT any section that has no relevant content:",
  "   - **What you were working on** — the overall goal across these turns, in plain language.",
  "   - **What Copilot did** — the approach as an ordered progression (turn by turn where it helps).",
  "   - **Net code changes** — the net effect on which files across the whole range, and why.",
  "   - **Commands run** — notable commands executed across the range and why.",
  "   - **Why** — the overall outcome and the reasoning behind it.",
  "",
  "Keep it tight and skimmable. Prefer short bullets over long paragraphs.",
].join("\n");
