import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { Explanation, StoredExplanation } from "../explain/ExplainStore";

/** Reads the explanations JSON file; returns [] if it's missing or unreadable. */
export async function loadExplanations(filePath: string): Promise<StoredExplanation[]> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Writes the explanations JSON file, creating the directory if needed. */
export async function saveExplanations(filePath: string, explanations: Explanation[]): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(explanations, null, 2), "utf8");
}
