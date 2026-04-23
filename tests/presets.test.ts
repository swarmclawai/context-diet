import { describe, expect, it } from "vitest";
import { filterOutput, parsePreset } from "../src/index.js";

describe("context-diet presets", () => {
  it("compresses test logs around failures", () => {
    const input = Array.from({ length: 200 }, (_, index) => `line ${index}`).join("\n") + "\nFAIL expected true received false\n";
    const result = filterOutput("test-log", input);
    expect(result.summary).toContain("FAIL expected");
    expect(result.estimatedCompactTokens).toBeLessThan(result.estimatedRawTokens);
  });

  it("summarizes git diffs", () => {
    const result = filterOutput("git-diff", "diff --git a/a b/a\n@@ -1 +1 @@\n-old\n+new\n");
    expect(result.summary).toContain("files: 1");
    expect(result.summary).toContain("+new");
  });

  it("validates preset names", () => {
    expect(() => parsePreset("unknown")).toThrow(/preset must be one of/);
  });
});
