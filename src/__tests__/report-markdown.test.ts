import { describe, expect, it } from "vitest";
import { formatAsMarkdown } from "@/components/Report";
import type { StressTestReport } from "@/types";

describe("Markdown report", () => {
  it.each([
    ["single line", "One", "> One"],
    ["multiple lines", "One\nTwo", "> One\n> Two"],
    ["separate paragraphs", "One\n\nTwo", "> One\n>\n> Two"],
    ["Windows line endings", "One\r\n\r\nTwo", "> One\n>\n> Two"],
    ["two blank lines", "One\n\n\n## Two", "> One\n>\n>\n> ## Two"],
  ])("quotes the whole opinion with %s", (_, originalOpinion, quoted) => {
    const report: StressTestReport = {
      originalOpinion,
      buildSummary: "Build",
      demolishSummary: "Critique",
      survivalAssessment: [],
      blindSpots: [],
      conclusion: "Conclusion",
      overallStrength: "moderate",
    };
    const json = JSON.stringify(report);
    expect(formatAsMarkdown(report)).toContain(
      `## 原始观点\n\n${quoted}\n\n## 核心论证（构建阶段）\n\nBuild`
    );
    expect(JSON.stringify(report)).toBe(json);
  });
});
