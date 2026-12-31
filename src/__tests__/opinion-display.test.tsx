import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Home from "@/app/page";
import { Report } from "@/components/Report";

const state = vi.hoisted(() => ({
  phase: "ready_to_build", opinion: "", rounds: 1, transcript: [],
}));
vi.mock("@/hooks/useDebate", () => ({ useDebate: () => ({ state }) }));

it.each(["First\n\nSecond", "First\r\n\r\nSecond", "Single line"])(
  "preserves the original opinion on both screens: %j",
  (opinion) => {
    state.opinion = opinion;
    const report = {
      originalOpinion: opinion,
      buildSummary: "",
      demolishSummary: "",
      survivalAssessment: [],
      blindSpots: [],
      conclusion: "",
      overallStrength: "moderate" as const,
    };
    for (const screen of [
      <Home key="confirmation" />,
      <Report key="report" report={report} opinion={opinion} transcript={[]} rounds={1} />,
    ]) {
      const container = document.createElement("div");
      container.innerHTML = renderToStaticMarkup(screen);
      const quote = container.querySelector("blockquote");
      expect(quote?.textContent).toBe(opinion.replaceAll("\r\n", "\n"));
      expect(quote?.classList.contains("whitespace-pre-wrap")).toBe(true);
    }
  },
);
