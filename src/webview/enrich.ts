// Bundled webview enrichment: sanitize + syntax highlight + math + diagrams.
// Built by esbuild (iife) to dist/webview-enrich.js and loaded via a nonced <script src>.
// Exposes two globals the inline client script calls:
//   window.chatLandmarksSanitize(htmlString) -> safe html string
//   window.chatLandmarksEnrich(containerEl)  -> highlight code, render math, render mermaid
import DOMPurify from "dompurify";
import hljs from "highlight.js";
import renderMathInElement from "katex/contrib/auto-render";
import mermaid from "mermaid";
import { fileIconHtml } from "./fileIcons";

declare global {
  interface Window {
    chatLandmarksSanitize: (html: string) => string;
    chatLandmarksEnrich: (container: HTMLElement) => void;
    chatLandmarksFileIcon: (nameOrUri: string) => string;
  }
}

function isDark(): boolean {
  return (
    document.body.classList.contains("vscode-dark") ||
    document.body.classList.contains("vscode-high-contrast")
  );
}

mermaid.initialize({
  startOnLoad: false,
  securityLevel: "strict",
  theme: isDark() ? "dark" : "default",
});

// Keep language/pill classes, data hooks, and svg icons through sanitization.
function sanitize(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ["class", "data-openfile", "data-tip"],
    ADD_TAGS: ["sub", "sup"],
  });
}

function highlightCode(container: HTMLElement): void {
  container.querySelectorAll("pre code").forEach((block) => {
    const el = block as HTMLElement;
    if (el.dataset.enhanced) return;
    // Skip mermaid — handled separately.
    if (el.className.includes("language-mermaid")) return;
    try {
      hljs.highlightElement(el);
    } catch {
      /* leave code un-highlighted on failure */
    }
    el.dataset.enhanced = "1";
  });
}

function renderMath(container: HTMLElement): void {
  try {
    renderMathInElement(container, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
      ],
      throwOnError: false,
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
    });
  } catch {
    /* leave math as raw text on failure */
  }
}

let mermaidSeq = 0;
function renderMermaid(container: HTMLElement): void {
  const blocks = container.querySelectorAll("code.language-mermaid");
  blocks.forEach((code) => {
    const pre = code.closest("pre") as HTMLElement | null;
    if (!pre || pre.dataset.mmdDone) return;
    // A concurrent enrich pass may already be handling this block (parse/render are async).
    if (pre.dataset.mmdBusy) return;
    const source = (code.textContent || "").trim();
    if (!source) return;
    pre.dataset.mmdBusy = "1";
    const id = "mmd-" + Date.now() + "-" + mermaidSeq++;
    // Validate BEFORE rendering: an incomplete (still-streaming) or invalid diagram would otherwise make
    // mermaid draw its "Syntax error" bomb graphic. suppressErrors makes parse resolve false, not throw.
    Promise.resolve()
      .then(() => mermaid.parse(source, { suppressErrors: true }))
      .then((ok) => {
        if (!ok) {
          // Keep the original code block; allow a later re-render (once streaming completes) to retry.
          delete pre.dataset.mmdBusy;
          return;
        }
        return mermaid.render(id, source).then(({ svg }) => {
          const host = document.createElement("div");
          host.className = "mermaid-diagram";
          host.innerHTML = svg;
          pre.dataset.mmdDone = "1";
          pre.replaceWith(host);
        });
      })
      .catch(() => {
        // Degrade gracefully: leave the code block, remove any stray measurement/error node mermaid left.
        cleanupMermaidArtifacts(id);
        delete pre.dataset.mmdBusy;
      });
  });
}

/** Removes any orphan nodes mermaid appends to the DOM for a given render id (incl. its error graphic). */
function cleanupMermaidArtifacts(id: string): void {
  [id, "d" + id].forEach((x) => {
    const node = document.getElementById(x);
    if (node && node.parentNode) node.parentNode.removeChild(node);
  });
}

function enrich(container: HTMLElement): void {
  if (!container) return;
  renderMermaid(container);
  highlightCode(container);
  renderMath(container);
}

window.chatLandmarksSanitize = sanitize;
window.chatLandmarksEnrich = enrich;
window.chatLandmarksFileIcon = fileIconHtml;
// Signal the inline client that enrichment helpers are ready — it re-renders if content is already shown
// (the client script runs first and paints the loading skeleton; this bundle is deferred).
window.dispatchEvent(new Event("chatLandmarks:ready"));
