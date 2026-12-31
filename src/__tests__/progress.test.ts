import { describe, it, expect } from "vitest";
import { countCompletedAgentTurns, getPhaseProgress } from "@/lib/progress";
import type {
  AgentMessage,
  BuildAgentRole,
  DemolishAgentRole,
  Phase,
} from "@/types";

const BUILD_AGENTS: BuildAgentRole[] = [
  "logician",
  "empiricist",
  "philosopher",
  "synthesizer",
];

const DEMOLISH_AGENTS: DemolishAgentRole[] = [
  "skeptic",
  "devils_advocate",
  "realist",
  "deconstructor",
];

function makeAgentTurn(
  phase: Phase,
  round: number,
  agentIndex: number
): AgentMessage {
  const role =
    phase === "build"
      ? BUILD_AGENTS[agentIndex]
      : DEMOLISH_AGENTS[agentIndex];

  return {
    id: `${phase}-${round}-${role}`,
    agentRole: role,
    phase,
    round,
    content: `Response from ${role} in round ${round}`,
    timestamp: 1000 + round * 10 + agentIndex,
  };
}

function makeRound(phase: Phase, round: number): AgentMessage[] {
  return [0, 1, 2, 3].map((i) => makeAgentTurn(phase, round, i));
}

function makeUserFeedback(
  phase: Phase,
  round: number,
  content: string
): AgentMessage {
  return {
    id: `user-${phase}-${round}-${content.length}`,
    agentRole: "user",
    phase,
    round,
    content,
    timestamp: 2000 + round * 10,
  };
}

describe("phase progress calculation", () => {
  it("tracks intermediate progress accurately before a round finishes", () => {
    const transcript: AgentMessage[] = [
      makeAgentTurn("build", 1, 0),
      makeAgentTurn("build", 1, 1),
    ];

    const result = getPhaseProgress(transcript, "build", 2);

    expect(result.completedTurns).toBe(2);
    expect(result.totalTurns).toBe(8);
    expect(result.progress).toBe(25);
  });

  it("counts 8 agent turns plus 1 user feedback as 8/8 (100%) and keeps feedback in transcript", () => {
    const feedback = makeUserFeedback("build", 1, "Please focus on economics.");
    const transcript: AgentMessage[] = [
      ...makeRound("build", 1),
      feedback,
      ...makeRound("build", 2),
    ];

    const result = getPhaseProgress(transcript, "build", 2);

    expect(result.completedTurns).toBe(8);
    expect(result.totalTurns).toBe(8);
    expect(result.progress).toBe(100);
    expect(transcript).toContain(feedback);
  });

  it("handles three completed rounds with user feedback in both build and demolish phases", () => {
    const buildFeedback1 = makeUserFeedback("build", 1, "Add data.");
    const buildFeedback2 = makeUserFeedback("build", 2, "Tighten logic.");
    const demolishFeedback1 = makeUserFeedback("demolish", 1, "Attack the core claim.");
    const demolishFeedback2 = makeUserFeedback("demolish", 2, "Check edge cases.");

    const transcript: AgentMessage[] = [
      ...makeRound("build", 1),
      buildFeedback1,
      ...makeRound("build", 2),
      buildFeedback2,
      ...makeRound("build", 3),
      ...makeRound("demolish", 1),
      demolishFeedback1,
      ...makeRound("demolish", 2),
      demolishFeedback2,
      ...makeRound("demolish", 3),
    ];

    const buildProgress = getPhaseProgress(transcript, "build", 3);
    const demolishProgress = getPhaseProgress(transcript, "demolish", 3);

    expect(buildProgress).toEqual({
      completedTurns: 12,
      totalTurns: 12,
      progress: 100,
    });
    expect(demolishProgress).toEqual({
      completedTurns: 12,
      totalTurns: 12,
      progress: 100,
    });
    expect(transcript.filter((m) => m.agentRole === "user")).toHaveLength(4);
  });

  it("ignores blank user feedback when counting progress", () => {
    const transcript: AgentMessage[] = [
      ...makeRound("build", 1),
      makeUserFeedback("build", 1, ""),
      makeUserFeedback("build", 1, "   "),
    ];

    expect(countCompletedAgentTurns(transcript, "build")).toBe(4);
    expect(getPhaseProgress(transcript, "build", 2)).toEqual({
      completedTurns: 4,
      totalTurns: 8,
      progress: 50,
    });
  });

  it("preserves the planned denominator when finishing early", () => {
    const transcript: AgentMessage[] = [
      ...makeRound("build", 1),
      makeUserFeedback("build", 1, "Good enough, let's flip."),
    ];

    const result = getPhaseProgress(transcript, "build", 3);

    expect(result.completedTurns).toBe(4);
    expect(result.totalTurns).toBe(12);
    expect(result.progress).toBeCloseTo((4 / 12) * 100);
  });

  it("does not clamp progress if agent turns exceed planned turns", () => {
    const transcript: AgentMessage[] = [
      ...makeRound("demolish", 1),
      makeAgentTurn("demolish", 2, 0),
    ];

    const result = getPhaseProgress(transcript, "demolish", 1);

    expect(result.completedTurns).toBe(5);
    expect(result.totalTurns).toBe(4);
    expect(result.progress).toBe(125);
  });
});