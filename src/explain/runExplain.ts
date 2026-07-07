import * as vscode from "vscode";
import type { ChatMessage } from "./types";
import { mapLmError, type ExplainErrorState } from "./mapLmError";

export interface ExplainRunResult {
  text: string;
  modelId?: string;
  error?: ExplainErrorState;
  cancelled?: boolean;
}

/** Assembles the bounded context given the model's budget + token counter (single-turn or range). */
export type ExplainContextBuilder = (opts: {
  tokenBudget: number;
  countTokens: (text: string) => number | PromiseLike<number>;
}) => Promise<ChatMessage[]>;

/** Reserve headroom for the model's output when computing the input budget. */
const OUTPUT_TOKEN_RESERVE = 2000;

/** Picks a language model via the broad selector (V3-Q1): prefer Copilot, else any; largest context first. */
export async function selectExplainModel(): Promise<vscode.LanguageModelChat | undefined> {
  try {
    const copilot = await vscode.lm.selectChatModels({ vendor: "copilot" });
    if (copilot.length > 0) return preferCapable(copilot);
  } catch {
    // fall through to the broad selector
  }
  try {
    const any = await vscode.lm.selectChatModels();
    return any.length > 0 ? preferCapable(any) : undefined;
  } catch {
    return undefined;
  }
}

function preferCapable(models: vscode.LanguageModelChat[]): vscode.LanguageModelChat {
  return [...models].sort((a, b) => b.maxInputTokens - a.maxInputTokens)[0]!;
}

/**
 * Runs one Explain request end to end: selects a model, assembles a bounded context (via the injected
 * builder — single-turn or range), streams the reply (calling onDelta with the accumulated text), and
 * maps any failure to a calm inline state. Cancelling keeps whatever partial text had streamed.
 */
export async function runExplain(
  buildContext: ExplainContextBuilder,
  token: vscode.CancellationToken,
  onDelta: (fullText: string) => void,
): Promise<ExplainRunResult> {
  const model = await selectExplainModel();
  if (!model) return { text: "", error: mapLmError({ code: "NotFound" }) };

  const budget = Math.max(1000, model.maxInputTokens - OUTPUT_TOKEN_RESERVE);
  const messages = await buildContext({
    tokenBudget: budget,
    countTokens: (text) => model.countTokens(text),
  });

  const lmMessages = messages.map((m) =>
    m.role === "assistant"
      ? vscode.LanguageModelChatMessage.Assistant(m.content)
      : vscode.LanguageModelChatMessage.User(m.content),
  );

  let acc = "";
  try {
    const response = await model.sendRequest(lmMessages, {}, token);
    for await (const fragment of response.text) {
      if (token.isCancellationRequested) break;
      acc += fragment;
      onDelta(acc);
    }
    if (token.isCancellationRequested) {
      return { text: acc, modelId: model.id, cancelled: true, error: mapLmError({ cancelled: true }) };
    }
    return { text: acc, modelId: model.id };
  } catch (err) {
    if (token.isCancellationRequested) {
      return { text: acc, modelId: model.id, cancelled: true, error: mapLmError({ cancelled: true }) };
    }
    const code = (err as { code?: string }).code;
    const message = (err as { message?: string }).message;
    return { text: acc, modelId: model.id, error: mapLmError({ code, message }) };
  }
}
