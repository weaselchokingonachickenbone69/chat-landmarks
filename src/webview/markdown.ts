import MarkdownIt from "markdown-it";
import footnote from "markdown-it-footnote";

/**
 * Faithful Markdown → HTML, using the same engine (markdown-it) VS Code uses, plus footnotes.
 * `html: true` passes through raw HTML the model emitted — the WEBVIEW sanitizes every answer with
 * DOMPurify before it enters the DOM (see enrich.ts), so this stays safe against injection.
 * Fenced ```mermaid blocks and $…$ math are left as-is for the webview to render (Mermaid / KaTeX).
 */
const md: MarkdownIt = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: false,
});
md.use(footnote);

export function renderMarkdown(markdown: string): string {
  if (!markdown) return "";
  return md.render(markdown);
}

/** Inline-only render (no wrapping <p>), for short strings like a tool's action title. */
export function renderMarkdownInline(markdown: string): string {
  if (!markdown) return "";
  return md.renderInline(markdown);
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
