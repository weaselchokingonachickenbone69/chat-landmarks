import type { ChatMessage, ExplainTurnInput, ExplainFileChange, BuildContextOptions } from "./types";
import { EXPLAIN_INSTRUCTIONS, RANGE_INSTRUCTIONS } from "./promptTemplate";

/** A content block with a priority: lower number = kept first when trimming. */
interface Block {
  priority: number;
  text: string;
}

const DEFAULT_PER_FILE_DIFF_LINES = 40;

/**
 * Assembles a bounded chat payload explaining a turn, fitting within a token budget.
 * Content is added in priority order (prompt -> code diffs -> answer -> commands); lower-priority
 * content is dropped when the budget is reached, with a note. Returns a `ChatMessage[]` (the host maps
 * to vscode.LanguageModelChatMessage), which is also the seed a future follow-up thread would continue.
 */
export function buildExplainContext(turn: ExplainTurnInput, opts: BuildContextOptions): Promise<ChatMessage[]> {
  const cap = opts.perFileDiffLineCap ?? DEFAULT_PER_FILE_DIFF_LINES;
  const blocks: Block[] = [];

  // Priority -1 - the instructions (always kept, always first).
  blocks.push({ priority: -1, text: opts.instructions ?? EXPLAIN_INSTRUCTIONS });

  // Priority 0 - the prompt (always kept).
  blocks.push({ priority: 0, text: `## The user's prompt\n${turn.prompt.trim()}` });

  // Priority 1 - code changes as capped diffs.
  const codeBlock = renderCodeChanges(turn.files, cap);
  if (codeBlock) blocks.push({ priority: 1, text: codeBlock });

  // Priority 2 - the answer prose + collapsed action counts.
  const answerBlock = renderAnswer(turn);
  if (answerBlock) blocks.push({ priority: 2, text: answerBlock });

  // Priority 3 - terminal commands (dropped first when over budget).
  const cmdBlock = renderCommands(turn.commands);
  if (cmdBlock) blocks.push({ priority: 3, text: cmdBlock });

  return fitToBudget(blocks, opts).then((content) => [{ role: "user", content }]);
}

export interface BuildRangeContextOptions extends BuildContextOptions {
  /** The range's NET diffs (union across members), rendered once at range level. */
  netFiles: ExplainFileChange[];
}

/**
 * Interface for the (deferred) map-reduce fallback used when a range is too large to fit even after
 * trimming: summarize each member, then synthesize those summaries. Concatenate + budget-fit is the
 * default strategy; this type only fixes the shape a future fallback would implement.
 */
export interface MapReduceRangeFallback {
  synthesize(perMemberSummaries: { id: string; summary: string }[], opts: BuildContextOptions): Promise<ChatMessage[]>;
}

/**
 * Assembles a bounded, chronology-preserving payload explaining a RANGE of contiguous turns (a group).
 * Members contribute their prompts (mandatory, in order) and their answer prose + action counts, and the
 * range's NET code changes are rendered once; lower-priority content is dropped first when over budget.
 * A size-one range is identical to the single-turn `buildExplainContext` result.
 */
export function buildRangeExplainContext(
  members: ExplainTurnInput[],
  opts: BuildRangeContextOptions,
): Promise<ChatMessage[]> {
  if (members.length === 1) return buildExplainContext(members[0]!, opts);

  const cap = opts.perFileDiffLineCap ?? DEFAULT_PER_FILE_DIFF_LINES;
  const blocks: Block[] = [];

  blocks.push({ priority: -1, text: opts.instructions ?? RANGE_INSTRUCTIONS });
  blocks.push({ priority: 0, text: renderRangePrompts(members) });

  const netBlock = renderRangeCodeChanges(opts.netFiles, cap);
  if (netBlock) blocks.push({ priority: 1, text: netBlock });

  const stepsBlock = renderRangeSteps(members);
  if (stepsBlock) blocks.push({ priority: 2, text: stepsBlock });

  const cmdBlock = renderCommands(members.flatMap((m) => m.commands));
  if (cmdBlock) blocks.push({ priority: 3, text: cmdBlock });

  return fitToBudget(blocks, opts).then((content) => [{ role: "user", content }]);
}

function renderRangePrompts(members: ExplainTurnInput[]): string {
  const parts: string[] = ["## The prompts, in order"];
  members.forEach((m, i) => parts.push(`${i + 1}. ${m.prompt.trim()}`));
  return parts.join("\n");
}

function renderRangeSteps(members: ExplainTurnInput[]): string | null {
  const steps: string[] = [];
  members.forEach((m, i) => {
    const actions = renderActionCounts(m.actionCounts);
    const prose = m.answerText.trim();
    if (!actions && !prose) return;
    const body: string[] = [`### Turn ${i + 1}`];
    if (actions) body.push(actions);
    if (prose) body.push(prose);
    steps.push(body.join("\n"));
  });
  if (steps.length === 0) return null;
  return ["## What Copilot did, step by step", ...steps].join("\n");
}

/** Net changes rendered once for the whole range (same per-file diff formatting as a single turn). */
function renderRangeCodeChanges(files: ExplainFileChange[], cap: number): string | null {
  const rendered = renderCodeChanges(files, cap);
  if (!rendered) return null;
  return rendered.replace(/^## Code changes/, "## Net code changes");
}

function renderCodeChanges(files: ExplainFileChange[], cap: number): string | null {
  if (files.length === 0) return null;
  const parts: string[] = ["## Code changes"];
  for (const f of files) {
    if (f.diffText == null) {
      parts.push(`### ${f.basename} (${f.kind}) - diff unavailable`);
      continue;
    }
    const { text, trimmed } = capLines(f.diffText, cap);
    const note = trimmed ? `\n(+${trimmed} more changed lines - representative slice shown)` : "";
    parts.push("### " + f.basename + " (" + f.kind + ")\n```diff\n" + text + "\n```" + note);
  }
  return parts.join("\n");
}

function renderAnswer(turn: ExplainTurnInput): string | null {
  const actions = renderActionCounts(turn.actionCounts);
  const prose = turn.answerText.trim();
  if (!actions && !prose) return null;
  const parts: string[] = ["## What Copilot's answer said"];
  if (actions) parts.push(actions);
  if (prose) parts.push(prose);
  return parts.join("\n");
}

function renderActionCounts(counts: Record<string, number>): string {
  const entries = Object.entries(counts).filter(([, n]) => n > 0);
  if (entries.length === 0) return "";
  return "Actions taken: " + entries.map(([k, n]) => `${k} ${n}`).join(", ") + ".";
}

function renderCommands(commands: ExplainTurnInput["commands"]): string | null {
  if (commands.length === 0) return null;
  const parts: string[] = ["## Terminal commands run"];
  for (const c of commands) {
    parts.push("- `" + c.command + "`" + (c.output ? " -> " + truncate(c.output, 200) : ""));
  }
  return parts.join("\n");
}

/** Keep the first `cap` lines of text; returns how many were trimmed. */
function capLines(text: string, cap: number): { text: string; trimmed: number } {
  const lines = text.split("\n");
  if (lines.length <= cap) return { text, trimmed: 0 };
  return { text: lines.slice(0, cap).join("\n"), trimmed: lines.length - cap };
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max) + "\u2026";
}

/** Joins blocks in priority order. Mandatory blocks (priority <= 0) are always kept; optional
 *  blocks (priority >= 1) are dropped lowest-priority-first when they would exceed the budget. */
async function fitToBudget(blocks: Block[], opts: BuildContextOptions): Promise<string> {
  const ordered = [...blocks].sort((a, b) => a.priority - b.priority);
  const kept: string[] = [];
  let dropped = 0;

  for (const block of ordered) {
    const mandatory = block.priority <= 0;
    const candidate = [...kept, block.text].join("\n\n");
    if (mandatory || (await opts.countTokens(candidate)) <= opts.tokenBudget) {
      kept.push(block.text);
    } else {
      dropped++;
    }
  }

  if (dropped > 0) kept.push("_(Some lower-priority context was omitted to fit the model's limit.)_");
  return kept.join("\n\n");
}
