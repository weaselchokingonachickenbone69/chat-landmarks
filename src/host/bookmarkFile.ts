import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { Bookmark } from "../bookmarks/BookmarkStore";

/** Reads the bookmarks JSON file; returns [] if it's missing or unreadable. */
export async function loadBookmarks(filePath: string): Promise<Bookmark[]> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Writes the bookmarks JSON file, creating the directory if needed. */
export async function saveBookmarks(filePath: string, bookmarks: Bookmark[]): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(bookmarks, null, 2), "utf8");
}
