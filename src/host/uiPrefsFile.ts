import * as fs from "node:fs/promises";
import * as path from "node:path";

export interface UiPrefs {
  railOpen: boolean;
  railWidth: number;
  /** Pinned session id (from the header picker). null/undefined = auto-follow latest. */
  selectedSessionId?: string | null;
}

export const DEFAULT_UI_PREFS: UiPrefs = { railOpen: false, railWidth: 260, selectedSessionId: null };

/** Reads the UI-preferences JSON file; returns defaults if missing or unreadable. */
export async function loadUiPrefs(filePath: string): Promise<UiPrefs> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      railOpen: typeof parsed?.railOpen === "boolean" ? parsed.railOpen : DEFAULT_UI_PREFS.railOpen,
      railWidth: typeof parsed?.railWidth === "number" ? parsed.railWidth : DEFAULT_UI_PREFS.railWidth,
      selectedSessionId: typeof parsed?.selectedSessionId === "string" ? parsed.selectedSessionId : null,
    };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

/** Writes the UI-preferences JSON file, creating the directory if needed. */
export async function saveUiPrefs(filePath: string, prefs: UiPrefs): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(prefs, null, 2), "utf8");
}
