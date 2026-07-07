import { describe, it, expect } from "vitest";
import { renderMarkdown } from "./markdown";

describe("renderMarkdown (fidelity)", () => {
  it("passes raw HTML through for the webview to sanitize (DOMPurify), rather than escaping it", () => {
    // Safety boundary moved to the webview: renderMarkdown renders faithfully; enrich.ts sanitizes.
    const html = renderMarkdown("<sub>x</sub> and <b>y</b>");
    expect(html).toContain("<sub>x</sub>");
    expect(html).toContain("<b>y</b>");
  });

  it("does not turn a javascript: markdown link into an anchor", () => {
    const html = renderMarkdown("[click](javascript:alert(1))");
    expect(html).not.toMatch(/<a[^>]*href=["']\s*javascript:/i);
    expect(html).toContain("click");
  });

  it("renders fenced code blocks with a language class (for the highlighter)", () => {
    const html = renderMarkdown("```ts\nconst x = 1 < 2;\n```");
    expect(html).toContain("<pre>");
    expect(html).toMatch(/<code[^>]*class="[^"]*language-ts/);
    expect(html).toContain("1 &lt; 2");
  });

  it("leaves ```mermaid blocks with a language-mermaid class (for the diagram renderer)", () => {
    const html = renderMarkdown("```mermaid\ngraph TD; A-->B;\n```");
    expect(html).toMatch(/class="[^"]*language-mermaid/);
    expect(html).toContain("A--&gt;B");
  });

  it("renders inline code and bold", () => {
    const html = renderMarkdown("Use `npm test` and **run** it");
    expect(html).toContain("<code>npm test</code>");
    expect(html).toContain("<strong>run</strong>");
  });

  it("renders GitHub-style tables", () => {
    const html = renderMarkdown("| a | b |\n|---|---|\n| 1 | 2 |");
    expect(html).toContain("<table>");
    expect(html).toContain("<th>a</th>");
    expect(html).toContain("<td>1</td>");
  });

  it("renders blockquotes and headings", () => {
    const html = renderMarkdown("# Title\n\n> a quote");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<blockquote>");
  });

  it("renders footnotes", () => {
    const html = renderMarkdown("Here[^1]\n\n[^1]: the note");
    expect(html).toContain("footnote");
  });

  it("preserves $…$ math delimiters as text for the math renderer", () => {
    const html = renderMarkdown("Euler: $e^{i\\pi}+1=0$");
    expect(html).toContain("$e^{i\\pi}+1=0$");
  });
});
