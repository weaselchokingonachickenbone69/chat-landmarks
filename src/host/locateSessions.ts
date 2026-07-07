import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";
import type { SessionFile } from "../session/pickCurrentSession";

/**
 * Lists every `<sessionId>.jsonl` in a `chatSessions` directory with its mtime.
 * Returns an empty list (never throws) when the directory is absent or unreadable.
 */
export async function listSessionFiles(chatSessionsDir: string): Promise<SessionFile[]> {
  let entries: string[];
  try {
    entries = await fs.readdir(chatSessionsDir);
  } catch {
    return [];
  }

  const files: SessionFile[] = [];
  for (const name of entries) {
    if (!name.endsWith(".jsonl")) continue;
    const full = path.join(chatSessionsDir, name);
    try {
      const stat = await fs.stat(full);
      if (stat.isFile()) files.push({ path: full, modifiedMs: stat.mtimeMs, size: stat.size });
    } catch {
      // ignore an entry that vanished or is unreadable
    }
  }
  return files;
}

/**
 * Machine-wide fallback: gathers session files from every
 * `workspaceStorage/<hash>/chatSessions` directory under the given root.
 */
export async function listAllSessionFiles(workspaceStorageRoot: string): Promise<SessionFile[]> {
  let hashes: string[];
  try {
    hashes = await fs.readdir(workspaceStorageRoot);
  } catch {
    return [];
  }

  const all: SessionFile[] = [];
  for (const hash of hashes) {
    const dir = path.join(workspaceStorageRoot, hash, "chatSessions");
    all.push(...(await listSessionFiles(dir)));
  }
  return all;
}

/**
 * Candidate `workspaceStorage` roots at VS Code's OS-standard user-data location,
 * across common product variants. Used only as a last resort when context-derived
 * paths yield nothing (e.g. the isolated Extension Development Host), so a real
 * install always prefers its own workspace's sessions.
 */
export function defaultWorkspaceStorageRoots(): string[] {
  const home = os.homedir();
  const products = ["Code", "Code - Insiders", "VSCodium"];

  let userDataBases: string[];
  if (process.platform === "darwin") {
    userDataBases = products.map((p) => path.join(home, "Library", "Application Support", p));
  } else if (process.platform === "win32") {
    const appData = process.env.APPDATA ?? path.join(home, "AppData", "Roaming");
    userDataBases = products.map((p) => path.join(appData, p));
  } else {
    const configBase = process.env.XDG_CONFIG_HOME ?? path.join(home, ".config");
    userDataBases = products.map((p) => path.join(configBase, p));
  }

  return userDataBases.map((base) => path.join(base, "User", "workspaceStorage"));
}

