import type { Settings, ExplainSections, ExplainStyle } from "../host/settingsFile";

export type ExplainMode = "single" | "group";

interface SectionCopy {
  heading: string;
  desc: string;
}
interface SectionDef {
  key: keyof ExplainSections;
  single?: SectionCopy;
  group?: SectionCopy;
}

/** Section registry, in display order. A section is emitted only when its toggle is on AND it has
 *  copy for the current mode (turn-by-turn has group copy only, so it never appears single-turn). */
const SECTIONS: SectionDef[] = [
  {
    key: "whatYouAsked",
    single: { heading: "What you asked", desc: "restate the intent of the prompt in plain language." },
    group: { heading: "What you were working on", desc: "the overall goal across these turns, in plain language." },
  },
  {
    key: "whatCopilotDid",
    single: { heading: "What Copilot did", desc: "the approach taken and key steps." },
    group: { heading: "What Copilot did", desc: "the approach as an ordered progression (turn by turn where it helps)." },
  },
  {
    key: "codeChanges",
    single: { heading: "Code changes", desc: "what changed in which files and why (only if there were code changes)." },
    group: { heading: "Net code changes", desc: "the net effect on which files across the whole range, and why." },
  },
  {
    key: "commandsRun",
    single: { heading: "Commands run", desc: "what was executed and why (only if commands were run)." },
    group: { heading: "Commands run", desc: "notable commands executed across the range and why." },
  },
  {
    key: "diagrams",
    single: { heading: "Diagrams", desc: "explain any diagram Copilot's answer contains (only if the answer includes one)." },
    group: { heading: "Diagrams", desc: "explain any diagram present in the answers across the range (only if one appears)." },
  },
  {
    key: "why",
    single: { heading: "Why", desc: "the outcome and the reasoning behind it." },
    group: { heading: "Why", desc: "the overall outcome and the reasoning behind it." },
  },
  {
    key: "turnByTurn",
    group: { heading: "Turn-by-turn breakdown", desc: "a brief line for each turn in order, showing how the work progressed." },
  },
];

const LENGTH_LINES: Record<ExplainStyle["length"], string> = {
  short: "Be brief — a few tight bullets per section; leave out minor detail.",
  medium: "Keep it tight and skimmable. Prefer short bullets over long paragraphs.",
  long: "Be thorough — include the relevant detail and context in each section.",
};
const REGISTER_LINES: Record<ExplainStyle["register"], string> = {
  plain: "Use plain, non-technical language a newcomer could follow; avoid jargon.",
  balanced: "Use clear language, reaching for technical terms only where they add precision.",
  technical: "Use precise technical language and proper terminology; assume an engineer audience.",
};
const FOCUS_LINES: Record<ExplainStyle["focus"], string> = {
  recap: "Emphasize WHAT happened — the concrete steps and outcomes.",
  balanced: "Balance what happened with why it was done.",
  reasoning: "Emphasize WHY — the intent, trade-offs, and reasoning behind the work.",
};

/**
 * Builds the Explain instruction string for the given settings + mode. The section toggles decide which
 * `###` sections the model is asked to produce; the three style dials decide the tone/length/emphasis.
 * Rides at the top of the leading user message (the VS Code LM API has no system-message support).
 */
export function buildExplainInstructions(settings: Settings, mode: ExplainMode): string {
  const lines: string[] = [];
  const subject = mode === "group" ? "this whole stretch" : "this turn";

  if (mode === "group") {
    lines.push(
      "You are explaining a CONTIGUOUS RANGE of past turns from a GitHub Copilot coding session to the developer",
      "who ran them — as one connected stretch of work, in order. Base your explanation ONLY on the context",
      "provided below. Do not invent files, commands, or details that are not present.",
      "",
      "Convey how the work PROGRESSED across the turns (what came first, what built on it, how it ended up), while",
      "still giving one overall picture.",
    );
  } else {
    lines.push(
      "You are explaining a single past turn from a GitHub Copilot coding session to the developer who ran it.",
      "Write a clear, concise explanation based ONLY on the context provided below. Do not invent files, commands,",
      "or details that are not present. If something isn't in the context, don't mention it.",
    );
  }

  lines.push(
    "",
    "Format your reply as Markdown, in this exact shape:",
    `1. First, a single one-sentence summary of what ${subject} accomplished (no heading, just the sentence).`,
    "2. Then these sections, each as a `###` heading — but OMIT any section that has no relevant content:",
  );

  for (const section of SECTIONS) {
    const copy = mode === "group" ? section.group : section.single;
    if (!copy) continue;
    if (!settings.explainSections[section.key]) continue;
    lines.push(`   - **${copy.heading}** — ${copy.desc}`);
  }

  lines.push(
    "",
    "Style:",
    `- ${LENGTH_LINES[settings.explainStyle.length]}`,
    `- ${REGISTER_LINES[settings.explainStyle.register]}`,
    `- ${FOCUS_LINES[settings.explainStyle.focus]}`,
  );

  return lines.join("\n");
}
