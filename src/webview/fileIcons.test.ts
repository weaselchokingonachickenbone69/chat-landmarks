import { describe, it, expect } from "vitest";
import { extOf, baseNameOf, fileIconHtml } from "./fileIcons";

describe("baseNameOf", () => {
  it("extracts the filename from a full file URI", () => {
    expect(baseNameOf("file:///Users/me/repo/src/app/main.ts")).toBe("main.ts");
  });
  it("strips :line and #L suffixes", () => {
    expect(baseNameOf("main.py:22")).toBe("main.py");
    expect(baseNameOf("backend/app/routes/stats.py#L12-L15")).toBe("stats.py");
  });
  it("keeps a leading dot for dotfiles", () => {
    expect(baseNameOf("/repo/.gitignore")).toBe(".gitignore");
  });
});

describe("extOf", () => {
  it("reads the extension from a plain filename", () => {
    expect(extOf("storage.py")).toBe("py");
  });
  it("returns empty for an extensionless name", () => {
    expect(extOf("LICENSE")).toBe("");
    expect(extOf("Makefile")).toBe("");
  });
});

describe("fileIconHtml", () => {
  const has = (html: string, needle: string) => expect(html).toContain(needle);

  it("gives a colored letter badge for TypeScript", () => {
    has(fileIconHtml("api.ts"), "lang-ts");
  });
  it("gives the React atom for a .tsx file", () => {
    has(fileIconHtml("EntryCard.tsx"), "#61DAFB");
  });
  it("gives the Python logo for a .py file", () => {
    has(fileIconHtml("main.py"), "#3776AB");
  });

  // The two originally-broken cases:
  it("gives a license ribbon for LICENSE (extensionless)", () => {
    has(fileIconHtml("LICENSE"), "#d4a72c");
    has(fileIconHtml("/repo/LICENSE.md"), "#d4a72c");
  });
  it("gives a config icon for .DS_Store", () => {
    has(fileIconHtml(".DS_Store"), "#9aa0a6");
  });

  it("recognizes special filenames (README, Dockerfile, Makefile, .gitignore)", () => {
    has(fileIconHtml("README.md"), "#519aba");
    has(fileIconHtml("Dockerfile"), "#2496ed");
    has(fileIconHtml("Dockerfile.dev"), "#2496ed"); // prefix rule
    has(fileIconHtml(".gitignore"), "#f05133");
  });

  it("recognizes dotfile config families (.env*, .eslintrc, .bashrc)", () => {
    has(fileIconHtml(".env"), "#9aa0a6");
    has(fileIconHtml(".env.local"), "#9aa0a6");
    has(fileIconHtml(".bashrc"), "#9aa0a6");
  });

  it("categorizes images, archives, lockfiles, docs", () => {
    has(fileIconHtml("photo.png"), "#a074c4");
    has(fileIconHtml("bundle.zip"), "#c8873f");
    has(fileIconHtml("yarn.lock"), "#c8a13f");
    has(fileIconHtml("data.csv"), "#4caf50");
    has(fileIconHtml("notes.txt"), "#9aa0a6");
  });

  it("normalizes every icon to a 32x32 / 14px box or a letter badge", () => {
    for (const name of ["LICENSE", ".DS_Store", "main.py", "photo.png", "unknown.xyz", "Makefile"]) {
      const html = fileIconHtml(name);
      const ok = html.includes('viewBox="0 0 32 32"') || html.includes("lang-ico");
      expect(ok, name).toBe(true);
    }
  });

  it("falls back to a generic outline for a truly unknown extension", () => {
    const html = fileIconHtml("weird.xyzzy");
    has(html, "currentColor");
    expect(html).not.toContain("lang-ico");
  });
});
