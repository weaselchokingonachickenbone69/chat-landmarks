import { describe, it, expect } from "vitest";
import { detectDrift } from "./detectDrift";

describe("detectDrift", () => {
  it("reports 'same' when the on-disk content matches the turn's after", () => {
    expect(detectDrift("hello\n", "hello\n")).toBe("same");
  });

  it("reports 'changed' when the on-disk content differs from the after", () => {
    expect(detectDrift("hello\n", "hello world\n")).toBe("changed");
  });

  it("reports 'missing' when the file is no longer present on disk", () => {
    expect(detectDrift("hello\n", null)).toBe("missing");
  });
});
