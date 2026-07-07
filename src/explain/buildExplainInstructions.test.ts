import { describe, it, expect } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../host/settingsFile";
import { buildExplainInstructions } from "./buildExplainInstructions";

function withSections(over: Partial<Settings["explainSections"]>): Settings {
  return { ...DEFAULT_SETTINGS, explainSections: { ...DEFAULT_SETTINGS.explainSections, ...over } };
}
function withStyle(over: Partial<Settings["explainStyle"]>): Settings {
  return { ...DEFAULT_SETTINGS, explainStyle: { ...DEFAULT_SETTINGS.explainStyle, ...over } };
}

describe("buildExplainInstructions", () => {
  it("emits the one-sentence summary instruction and the sectioned skeleton", () => {
    const out = buildExplainInstructions(DEFAULT_SETTINGS, "single");
    expect(out).toContain("one-sentence summary");
    expect(out).toContain("**What you asked**");
  });

  it("omits a disabled section but keeps the others", () => {
    const out = buildExplainInstructions(withSections({ codeChanges: false }), "single");
    expect(out).not.toContain("**Code changes**");
    expect(out).toContain("**What you asked**");
    expect(out).toContain("**Why**");
  });

  it("always includes the one-sentence summary even when every section is disabled", () => {
    const off = withSections({
      whatYouAsked: false,
      whatCopilotDid: false,
      codeChanges: false,
      commandsRun: false,
      diagrams: false,
      why: false,
      turnByTurn: false,
    });
    const out = buildExplainInstructions(off, "single");
    expect(out).toContain("one-sentence summary");
    expect(out).not.toContain("**What you asked**");
  });

  it("phrases the diagrams section as grounded (only when a diagram is present)", () => {
    const out = buildExplainInstructions(DEFAULT_SETTINGS, "single");
    expect(out).toMatch(/\*\*Diagrams\*\* — .*only if the answer includes one/);
  });

  it("includes the turn-by-turn section only in group mode", () => {
    const group = buildExplainInstructions(DEFAULT_SETTINGS, "group");
    const single = buildExplainInstructions(DEFAULT_SETTINGS, "single");
    expect(group).toContain("**Turn-by-turn breakdown**");
    // turnByTurn defaults ON, but single-turn must never emit it
    expect(single).not.toContain("Turn-by-turn");
  });

  it("uses group-appropriate section naming", () => {
    const group = buildExplainInstructions(DEFAULT_SETTINGS, "group");
    const single = buildExplainInstructions(DEFAULT_SETTINGS, "single");
    expect(group).toContain("**Net code changes**");
    expect(group).toContain("**What you were working on**");
    expect(single).toContain("**Code changes**");
    expect(single).toContain("**What you asked**");
    expect(single).not.toContain("**Net code changes**");
  });

  it("injects the Length dial phrasing and changes with the stop", () => {
    const short = buildExplainInstructions(withStyle({ length: "short" }), "single");
    const long = buildExplainInstructions(withStyle({ length: "long" }), "single");
    expect(short).toContain("Be brief");
    expect(long).toContain("Be thorough");
    expect(short).not.toBe(long);
  });

  it("injects the Register dial phrasing", () => {
    const plain = buildExplainInstructions(withStyle({ register: "plain" }), "single");
    const technical = buildExplainInstructions(withStyle({ register: "technical" }), "single");
    expect(plain).toContain("plain, non-technical language");
    expect(technical).toContain("precise technical language");
  });

  it("injects the Focus dial phrasing", () => {
    const recap = buildExplainInstructions(withStyle({ focus: "recap" }), "single");
    const reasoning = buildExplainInstructions(withStyle({ focus: "reasoning" }), "single");
    expect(recap).toContain("Emphasize WHAT happened");
    expect(reasoning).toContain("Emphasize WHY");
  });

  it("reproduces the full default instruction shape for both modes", () => {
    const single = buildExplainInstructions(DEFAULT_SETTINGS, "single");
    for (const h of ["**What you asked**", "**What Copilot did**", "**Code changes**", "**Commands run**", "**Why**"]) {
      expect(single).toContain(h);
    }
    expect(single).toContain("one-sentence summary");
    expect(single).toContain("Keep it tight and skimmable"); // medium/balanced/balanced default style
    expect(single).not.toContain("Turn-by-turn");

    const group = buildExplainInstructions(DEFAULT_SETTINGS, "group");
    for (const h of ["**What you were working on**", "**Net code changes**", "**Turn-by-turn breakdown**", "**Why**"]) {
      expect(group).toContain(h);
    }
  });
});
