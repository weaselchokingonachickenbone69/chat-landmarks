const esbuild = require("esbuild");
const fs = require("node:fs");
const path = require("node:path");

const production = process.argv.includes("--production");
const watch = process.argv.includes("--watch");

/** Copy KaTeX's CSS + fonts into media/katex so the webview can load them via local resource URIs. */
function copyKatexAssets() {
  const src = path.join("node_modules", "katex", "dist");
  const dest = path.join("media", "katex");
  fs.mkdirSync(path.join(dest, "fonts"), { recursive: true });
  fs.copyFileSync(path.join(src, "katex.min.css"), path.join(dest, "katex.min.css"));
  const fontsSrc = path.join(src, "fonts");
  for (const f of fs.readdirSync(fontsSrc)) {
    if (f.endsWith(".woff2")) fs.copyFileSync(path.join(fontsSrc, f), path.join(dest, "fonts", f));
  }
  console.log("[assets] copied KaTeX css + woff2 fonts to media/katex");
}

async function main() {
  copyKatexAssets();

  const host = await esbuild.context({
    entryPoints: ["src/extension.ts"],
    bundle: true,
    format: "cjs",
    platform: "node",
    target: "node18",
    outfile: "dist/extension.js",
    external: ["vscode"],
    sourcemap: !production,
    minify: production,
    logLevel: "info",
  });

  const webview = await esbuild.context({
    entryPoints: ["src/webview/enrich.ts"],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2020",
    outfile: "dist/webview-enrich.js",
    sourcemap: !production,
    minify: true,
    logLevel: "info",
  });

  if (watch) {
    await host.watch();
    await webview.watch();
    console.log("[esbuild] watching…");
  } else {
    await host.rebuild();
    await webview.rebuild();
    await host.dispose();
    await webview.dispose();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
