import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { loadSettings, saveSettings, DEFAULT_SETTINGS } from "./settingsFile";

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "che-settings-"));
});
afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

describe("settingsFile", () => {
  it("returns defaults when the file is missing", async () => {
    const s = await loadSettings(path.join(dir, "settings.json"));
    expect(s).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps present valid fields and defaults the rest for a partial file", async () => {
    const p = path.join(dir, "settings.json");
    await fs.writeFile(
      p,
      JSON.stringify({ confirmBeforeDeletingBookmark: false, explainStyle: { length: "long" } }),
      "utf8",
    );
    const s = await loadSettings(p);
    expect(s.confirmBeforeDeletingBookmark).toBe(false);
    expect(s.explainStyle.length).toBe("long");
    // untouched fields fall back to defaults
    expect(s.doubleClickToRename).toBe(true);
    expect(s.explainStyle.register).toBe("balanced");
    expect(s.contentsPaneStartup).toBe("remember");
    expect(s.explainSections).toEqual(DEFAULT_SETTINGS.explainSections);
  });

  it("falls back to defaults for invalid enum/boolean values", async () => {
    const p = path.join(dir, "settings.json");
    await fs.writeFile(
      p,
      JSON.stringify({
        confirmBeforeDeletingBookmark: "yes",
        contentsPaneStartup: "banana",
        colorContrast: 3,
        explainStyle: { length: 5, register: "shouty", focus: null },
        explainSections: { why: "nope" },
      }),
      "utf8",
    );
    const s = await loadSettings(p);
    expect(s.confirmBeforeDeletingBookmark).toBe(true);
    expect(s.contentsPaneStartup).toBe("remember");
    expect(s.colorContrast).toBe("normal");
    expect(s.explainStyle).toEqual(DEFAULT_SETTINGS.explainStyle);
    expect(s.explainSections.why).toBe(true);
  });

  it("ignores unknown fields", async () => {
    const p = path.join(dir, "settings.json");
    await fs.writeFile(p, JSON.stringify({ nope: 1, explainStyle: { bogus: "x", length: "short" } }), "utf8");
    const s = await loadSettings(p);
    expect(s).not.toHaveProperty("nope");
    expect(s.explainStyle).not.toHaveProperty("bogus");
    expect(s.explainStyle.length).toBe("short");
  });

  it("returns defaults for corrupt JSON", async () => {
    const p = path.join(dir, "settings.json");
    await fs.writeFile(p, "{ not valid json ", "utf8");
    const s = await loadSettings(p);
    expect(s).toEqual(DEFAULT_SETTINGS);
  });

  it("round-trips a saved settings object", async () => {
    const p = path.join(dir, "nested", "settings.json");
    const custom: typeof DEFAULT_SETTINGS = {
      confirmBeforeDeletingBookmark: false,
      doubleClickToRename: false,
      contentsPaneStartup: "closed",
      explainSections: {
        whatYouAsked: false,
        whatCopilotDid: true,
        codeChanges: false,
        commandsRun: true,
        diagrams: false,
        why: true,
        turnByTurn: false,
      },
      explainStyle: { length: "long", register: "technical", focus: "reasoning" },
      colorContrast: "extra",
    };
    await saveSettings(p, custom);
    const s = await loadSettings(p);
    expect(s).toEqual(custom);
  });
});
