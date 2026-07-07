import * as fs from "node:fs/promises";
import * as path from "node:path";

export type ContentsPaneStartup = "open" | "closed" | "remember";
export type ExplainLength = "short" | "medium" | "long";
export type ExplainRegister = "plain" | "balanced" | "technical";
export type ExplainFocus = "recap" | "balanced" | "reasoning";
export type ColorContrast = "low" | "normal" | "high" | "extra";

export interface ExplainSections {
  whatYouAsked: boolean;
  whatCopilotDid: boolean;
  codeChanges: boolean;
  commandsRun: boolean;
  diagrams: boolean;
  why: boolean;
  /** Group-only: a turn-by-turn breakdown. Ignored for single-turn explanations. */
  turnByTurn: boolean;
}

export interface ExplainStyle {
  length: ExplainLength;
  register: ExplainRegister;
  focus: ExplainFocus;
}

export interface Settings {
  confirmBeforeDeletingBookmark: boolean;
  doubleClickToRename: boolean;
  contentsPaneStartup: ContentsPaneStartup;
  explainSections: ExplainSections;
  explainStyle: ExplainStyle;
  colorContrast: ColorContrast;
}

export const DEFAULT_SETTINGS: Settings = {
  confirmBeforeDeletingBookmark: true,
  doubleClickToRename: true,
  contentsPaneStartup: "remember",
  explainSections: {
    whatYouAsked: true,
    whatCopilotDid: true,
    codeChanges: true,
    commandsRun: true,
    diagrams: true,
    why: true,
    turnByTurn: true,
  },
  explainStyle: { length: "medium", register: "balanced", focus: "balanced" },
  colorContrast: "normal",
};

/** Reads the settings JSON file; returns defaults if missing or unreadable. */
export async function loadSettings(filePath: string): Promise<Settings> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return coerceSettings(parsed);
  } catch {
    return cloneDefaults();
  }
}

/** Writes the settings JSON file, creating the directory if needed. */
export async function saveSettings(filePath: string, settings: Settings): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(settings, null, 2), "utf8");
}

function cloneDefaults(): Settings {
  return {
    ...DEFAULT_SETTINGS,
    explainSections: { ...DEFAULT_SETTINGS.explainSections },
    explainStyle: { ...DEFAULT_SETTINGS.explainStyle },
  };
}

export function coerceSettings(parsed: any): Settings {
  const d = DEFAULT_SETTINGS;
  const p = parsed && typeof parsed === "object" ? parsed : {};
  const ps = p.explainSections && typeof p.explainSections === "object" ? p.explainSections : {};
  const py = p.explainStyle && typeof p.explainStyle === "object" ? p.explainStyle : {};
  return {
    confirmBeforeDeletingBookmark: bool(p.confirmBeforeDeletingBookmark, d.confirmBeforeDeletingBookmark),
    doubleClickToRename: bool(p.doubleClickToRename, d.doubleClickToRename),
    contentsPaneStartup: oneOf(p.contentsPaneStartup, ["open", "closed", "remember"], d.contentsPaneStartup),
    explainSections: {
      whatYouAsked: bool(ps.whatYouAsked, d.explainSections.whatYouAsked),
      whatCopilotDid: bool(ps.whatCopilotDid, d.explainSections.whatCopilotDid),
      codeChanges: bool(ps.codeChanges, d.explainSections.codeChanges),
      commandsRun: bool(ps.commandsRun, d.explainSections.commandsRun),
      diagrams: bool(ps.diagrams, d.explainSections.diagrams),
      why: bool(ps.why, d.explainSections.why),
      turnByTurn: bool(ps.turnByTurn, d.explainSections.turnByTurn),
    },
    explainStyle: {
      length: oneOf(py.length, ["short", "medium", "long"], d.explainStyle.length),
      register: oneOf(py.register, ["plain", "balanced", "technical"], d.explainStyle.register),
      focus: oneOf(py.focus, ["recap", "balanced", "reasoning"], d.explainStyle.focus),
    },
    colorContrast: oneOf(p.colorContrast, ["low", "normal", "high", "extra"], d.colorContrast),
  };
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}
