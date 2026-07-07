/**
 * Language/file-type icons for reference pills, approximating VS Code's file-icon themes so the
 * companion's file pills read like Copilot's (recognizable icon + filename).
 *
 * Resolution order (see fileIconHtml):
 *   1. special full-filename rules (LICENSE, README, Dockerfile, .gitignore, .DS_Store, *.lock, .env*, …)
 *   2. shape logos by extension (Python, React, JSON, Markdown, HTML, CSS, image, archive, …)
 *   3. colored letter badges by extension (TS, JS, GO, C#, …)
 *   4. dotfile → config gear; otherwise a neutral generic file outline.
 *
 * Every icon is normalized to a single 32×32 viewBox at 14px so pills align consistently.
 */

/** The bare filename from a name/URI, stripping query, `:line`, and `#L` suffixes. */
export function baseNameOf(nameOrUri: string): string {
  const noQuery = nameOrUri.split(/[?]/)[0] ?? nameOrUri;
  const noHash = noQuery.replace(/#L?\d.*$/i, "");
  const seg = noHash.replace(/[/\\]+$/, "").split(/[/\\]/).pop() ?? noHash;
  return seg.replace(/:\d.*$/, "");
}

/** Extension (lowercased, no dot) from a filename, URI, or label like "main.py:22" / "main.py#L3". */
export function extOf(nameOrUri: string): string {
  const base = baseNameOf(nameOrUri);
  const match = /\.([A-Za-z0-9]+)$/.exec(base);
  return match ? match[1]!.toLowerCase() : "";
}

function svg(inner: string): string {
  return `<svg viewBox="0 0 32 32" width="14" height="14" aria-hidden="true">${inner}</svg>`;
}
function shape(inner: string): string {
  return `<span class="file-pill-ico">${svg(inner)}</span>`;
}

/* ---------------- shape logos (colored) ---------------- */

const PYTHON = shape(
  '<path fill="#3776AB" d="M15.7 3c-2.6 0-4.4.5-4.4 3.4v2.3h4.6v.6H9.1C6.3 9.3 4 10.5 4 15.4c0 4.6 2 5.9 4.5 5.9h1.9v-2.9c0-2.8 2.4-5 5.1-5h4.5c2.2 0 4-1.8 4-4V6.4C24 4 22.3 3 19.7 3h-4zm-2.6 1.6c.6 0 1 .5 1 1.1 0 .6-.4 1-1 1-.6 0-1-.4-1-1 0-.6.4-1.1 1-1.1z"/>' +
    '<path fill="#FFD43B" d="M24.4 9.4v2.7c0 2.9-2.5 5.1-5.1 5.1h-4.5c-2.2 0-4 1.8-4 4v3.4C10.8 30.5 12.6 31 15.7 31c3 0 5.2-.5 5.2-3.4v-2.3h-4.6v-.6h7c2.5 0 3.4-1.7 4.3-4.3.9-2.7.9-5.3 0-8-.7-1.9-1.8-2.9-4.3-2.9h-.9zm-5.1 15.6c.6 0 1 .5 1 1.1 0 .6-.4 1-1 1-.6 0-1-.4-1-1 0-.6.4-1.1 1-1.1z"/>',
);
const REACT = shape(
  '<g fill="none" stroke="#61DAFB" stroke-width="1.5"><ellipse cx="16" cy="16" rx="12" ry="4.6"/>' +
    '<ellipse cx="16" cy="16" rx="12" ry="4.6" transform="rotate(60 16 16)"/>' +
    '<ellipse cx="16" cy="16" rx="12" ry="4.6" transform="rotate(120 16 16)"/></g>' +
    '<circle cx="16" cy="16" r="2.3" fill="#61DAFB"/>',
);
const JSON_ICON = shape(
  '<path fill="none" stroke="#F5C242" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ' +
    'd="M13 5c-2.6.3-2.6 2.3-2.6 4.4S10.4 14 7.8 14c2.6 0 2.6 2.3 2.6 4.4s0 4.1 2.6 4.4M19 5c2.6.3 2.6 2.3 2.6 4.4S21.6 14 24.2 14c-2.6 0-2.6 2.3-2.6 4.4s0 4.1-2.6 4.4"/>',
);
const MARKDOWN = shape(
  '<rect x="3" y="8" width="26" height="16" rx="2.5" fill="none" stroke="#519aba" stroke-width="2"/>' +
    '<path fill="none" stroke="#519aba" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M8 20v-8l4 4 4-4v8M22 12v6M19 15l3 3 3-3"/>',
);
const HTML = shape('<path fill="none" stroke="#e44d26" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M12 10l-6 6 6 6M20 10l6 6-6 6"/>');
const XML = shape('<path fill="none" stroke="#7ea6c9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M12 10l-6 6 6 6M20 10l6 6-6 6"/>');
const CSS = shape('<path fill="none" stroke="#519aba" stroke-width="2.2" stroke-linecap="round" d="M12 6l-2 20M22 6l-2 20M7 12h20M6 20h20"/>');
const SCSS = shape('<path fill="none" stroke="#cd6799" stroke-width="2.2" stroke-linecap="round" d="M12 6l-2 20M22 6l-2 20M7 12h20M6 20h20"/>');

/* ---------------- category icons ---------------- */

/** A page outline (base for document-like category icons). */
function page(stroke: string, inner = ""): string {
  return shape(
    `<path d="M8 3h11l5 5v21H8z" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round"/>` +
      `<path d="M19 3v5h5" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round"/>${inner}`,
  );
}

const LICENSE = shape(
  '<circle cx="16" cy="13" r="7" fill="none" stroke="#d4a72c" stroke-width="2"/>' +
    '<path d="M12 12l3 3 5-6" fill="none" stroke="#d4a72c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M12 19l-2 9 6-3 6 3-2-9" fill="none" stroke="#d4a72c" stroke-width="2" stroke-linejoin="round"/>',
);
const README = page("#519aba", '<path d="M11 14h10M11 18h10M11 22h6" stroke="#519aba" stroke-width="1.7" stroke-linecap="round"/>');
const TEXT = page("#9aa0a6", '<path d="M11 14h10M11 18h10M11 22h6" stroke="#9aa0a6" stroke-width="1.7" stroke-linecap="round"/>');
const PDF = page("#e0524f", '<path d="M11 20h10M11 23h7" stroke="#e0524f" stroke-width="1.7" stroke-linecap="round"/><path d="M11 16h4v-2h-4z" fill="#e0524f"/>');
const CSV = page("#4caf50", '<path d="M11 14h10M11 18h10M11 22h10M15 12v14M21 12v14" stroke="#4caf50" stroke-width="1.3"/>');

const CONFIG = shape(
  '<circle cx="16" cy="16" r="4" fill="none" stroke="#9aa0a6" stroke-width="2"/>' +
    '<path d="M16 4v4M16 24v4M4 16h4M24 16h4M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3" stroke="#9aa0a6" stroke-width="2" stroke-linecap="round"/>',
);
const GIT = shape(
  '<path d="M6 16h12" stroke="#f05133" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="6" cy="16" r="3" fill="none" stroke="#f05133" stroke-width="2"/>' +
    '<circle cx="20" cy="9" r="3" fill="none" stroke="#f05133" stroke-width="2"/>' +
    '<circle cx="20" cy="23" r="3" fill="none" stroke="#f05133" stroke-width="2"/>' +
    '<path d="M18 11l-6 4M18 21l-6-4" stroke="#f05133" stroke-width="2"/>',
);
const DOCKER = shape(
  '<path d="M4 18h22c0 4-3 8-8 8H12c-4 0-8-3-8-8z" fill="none" stroke="#2496ed" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M8 18v-4h4v4M14 18v-4h4v4M14 12v-4h4v4M20 18v-4h4v4" fill="none" stroke="#2496ed" stroke-width="1.6"/>',
);
const BUILD = shape(
  '<path d="M20 5a5 5 0 00-6.5 6.5L5 20l4 4 8.5-8.5A5 5 0 0024 9l-3.5 3.5-2-2L22 7a5 5 0 00-2-2z" fill="none" stroke="#9aa0a6" stroke-width="1.7" stroke-linejoin="round"/>',
);
const IMAGE = shape(
  '<rect x="4" y="6" width="24" height="20" rx="2.5" fill="none" stroke="#a074c4" stroke-width="1.8"/>' +
    '<circle cx="11" cy="13" r="2.3" fill="#a074c4"/>' +
    '<path d="M6 24l7-7 4 4 3-3 6 6" fill="none" stroke="#a074c4" stroke-width="1.8" stroke-linejoin="round"/>',
);
const ARCHIVE = shape(
  '<rect x="6" y="4" width="20" height="24" rx="2" fill="none" stroke="#c8873f" stroke-width="1.8"/>' +
    '<path d="M16 4v6M13 7h6M16 13v3M16 19v3" stroke="#c8873f" stroke-width="1.8" stroke-linecap="round"/>' +
    '<rect x="14" y="22" width="4" height="4" rx="1" fill="#c8873f"/>',
);
const LOCK = shape(
  '<rect x="7" y="14" width="18" height="14" rx="2.5" fill="none" stroke="#c8a13f" stroke-width="1.8"/>' +
    '<path d="M11 14v-3a5 5 0 0110 0v3" fill="none" stroke="#c8a13f" stroke-width="1.8"/>',
);
const DB = shape(
  '<ellipse cx="16" cy="8" rx="10" ry="4" fill="none" stroke="#dad04b" stroke-width="1.8"/>' +
    '<path d="M6 8v16c0 2.2 4.5 4 10 4s10-1.8 10-4V8M6 16c0 2.2 4.5 4 10 4s10-1.8 10-4" fill="none" stroke="#dad04b" stroke-width="1.8"/>',
);
const GENERIC = page("currentColor");

/* ---------------- letter badges ---------------- */

const MONO: Record<string, [string, string]> = {
  ts: ["TS", "lang-ts"], mts: ["TS", "lang-ts"], cts: ["TS", "lang-ts"],
  js: ["JS", "lang-js"], mjs: ["JS", "lang-js"], cjs: ["JS", "lang-js"],
  go: ["GO", "lang-go"], c: ["C", "lang-c"], h: ["H", "lang-c"],
  cpp: ["C+", "lang-cpp"], cc: ["C+", "lang-cpp"], cxx: ["C+", "lang-cpp"], hpp: ["C+", "lang-cpp"],
  cs: ["C#", "lang-cs"], kt: ["KT", "lang-kt"], kts: ["KT", "lang-kt"], java: ["JV", "lang-java"],
  rs: ["RS", "lang-rs"], php: ["PH", "lang-php"], rb: ["RB", "lang-rb"], swift: ["SW", "lang-swift"],
  sql: ["SQ", "lang-sql"], yaml: ["YML", "lang-yaml"], yml: ["YML", "lang-yaml"], toml: ["TOM", "lang-yaml"],
  sh: ["SH", "lang-sh"], bash: ["SH", "lang-sh"], zsh: ["SH", "lang-sh"],
  vue: ["V", "lang-go"], dart: ["DA", "lang-c"], lua: ["LU", "lang-cpp"], scala: ["SC", "lang-php"],
  r: ["R", "lang-c"], pl: ["PL", "lang-php"], ex: ["EX", "lang-php"], exs: ["EX", "lang-php"],
};

/* ---------------- shape lookups by extension ---------------- */

const SHAPE_EXT: Record<string, string> = {
  py: PYTHON, tsx: REACT, jsx: REACT, json: JSON_ICON, jsonc: JSON_ICON, json5: JSON_ICON,
  md: MARKDOWN, markdown: MARKDOWN, mdx: MARKDOWN,
  html: HTML, htm: HTML, xml: XML, svg: XML, xaml: XML,
  css: CSS, scss: SCSS, sass: SCSS, less: SCSS,
  txt: TEXT, text: TEXT, log: TEXT, rtf: TEXT,
  csv: CSV, tsv: CSV, pdf: PDF,
  png: IMAGE, jpg: IMAGE, jpeg: IMAGE, gif: IMAGE, webp: IMAGE, bmp: IMAGE, ico: IMAGE, icns: IMAGE, tiff: IMAGE, avif: IMAGE,
  zip: ARCHIVE, tar: ARCHIVE, gz: ARCHIVE, tgz: ARCHIVE, rar: ARCHIVE, "7z": ARCHIVE, bz2: ARCHIVE, xz: ARCHIVE, jar: ARCHIVE,
  db: DB, sqlite: DB, sqlite3: DB,
  lock: LOCK,
  env: CONFIG, ini: CONFIG, cfg: CONFIG, conf: CONFIG, properties: CONFIG,
};

/* ---------------- special full-filename rules ---------------- */

/** Exact filename → icon (lowercased key). */
const SPECIAL_NAME: Record<string, string> = {
  license: LICENSE, "license.md": LICENSE, "license.txt": LICENSE,
  licence: LICENSE, "licence.md": LICENSE, copying: LICENSE, "copying.txt": LICENSE, notice: LICENSE,
  readme: README, "readme.md": README, "readme.txt": README, "readme.rst": README,
  changelog: README, "changelog.md": README, "changes.md": README, history: README,
  contributing: README, "contributing.md": README, authors: README, "code_of_conduct.md": README,
  dockerfile: DOCKER, "docker-compose.yml": DOCKER, "docker-compose.yaml": DOCKER, ".dockerignore": DOCKER,
  makefile: BUILD, "cmakelists.txt": BUILD, "build.gradle": BUILD, "build.gradle.kts": BUILD,
  "pom.xml": BUILD, rakefile: BUILD, gemfile: BUILD, procfile: BUILD, ".babelrc": CONFIG,
  "go.mod": BUILD, "go.sum": LOCK,
  ".gitignore": GIT, ".gitattributes": GIT, ".gitmodules": GIT, ".gitkeep": GIT,
  ".ds_store": CONFIG, "thumbs.db": CONFIG, ".editorconfig": CONFIG, ".npmrc": CONFIG, ".nvmrc": CONFIG,
  ".prettierrc": CONFIG, ".prettierignore": CONFIG, ".eslintrc": CONFIG, ".eslintignore": CONFIG,
  ".env": CONFIG, ".bashrc": CONFIG, ".zshrc": CONFIG, ".profile": CONFIG,
};

/** Returns a complete inline icon element for a file name/URI. */
export function fileIconHtml(nameOrUri: string): string {
  const base = baseNameOf(nameOrUri);
  const lower = base.toLowerCase();

  // 1. special full-filename rules (exact, then prefix/suffix patterns)
  const special = SPECIAL_NAME[lower];
  if (special) return special;
  if (lower.startsWith(".env")) return CONFIG;          // .env.local, .env.production, …
  if (lower.startsWith("dockerfile")) return DOCKER;    // Dockerfile.dev, …
  if (lower.startsWith(".git")) return GIT;             // .gitconfig, …
  if (lower.endsWith(".lock")) return LOCK;             // yarn.lock, Cargo.lock, poetry.lock, …

  // 2. shape logos by extension
  const ext = extOf(base);
  const shapeIcon = SHAPE_EXT[ext];
  if (shapeIcon) return shapeIcon;

  // 3. colored letter badges by extension
  const mono = MONO[ext];
  if (mono) return `<span class="lang-ico ${mono[1]}">${mono[0]}</span>`;

  // 4. dotfile → config gear; otherwise generic file outline
  if (base.startsWith(".")) return CONFIG;
  return GENERIC;
}
