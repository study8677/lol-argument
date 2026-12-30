import { describe, expect, it } from "vitest";
import { debateReducer, initialState } from "@/hooks/useDebate";
import type { DebateState } from "@/types";

function makeRoundDoneState(phase: "build_round_done" | "demolish_round_done"): DebateState {
  const activePhase = phase === "build_round_done" ? "build" : "demolish";
  return {
    ...initialState,
    phase,
    opinion: "Test opinion",
    rounds: 3,
    currentRound: 1,
    transcript: [
      {
        id: `${activePhase}-1-logician`,
        agentRole: activePhase === "build" ? "logician" : "skeptic",
        phase: activePhase,
        round: 1,
        content: "Initial argument",
        timestamp: 1700000000000,
      },
    ],
  };
}

describe("early finish preserves nonblank user feedback", () => {
  it("appends nonblank build feedback once before BUILD_DONE", () => {
    let state = makeRoundDoneState("build_round_done");
    const feedback = "  Keep this key point\nwith a second line  ";
    const trimmed = feedback.trim();
    if (trimmed) {
      state = debateReducer(state, {
        type: "ADD_USER_MESSAGE",
        content: trimmed,
        phase: "build",
        round: state.currentRound,
      });
    }
    state = debateReducer(state, { type: "BUILD_DONE" });

    expect(state.phase).toBe("built");
    const userMsgs = state.transcript.filter((m) => m.agentRole === "user");
    expect(userMsgs).toHaveLength(1);
    expect(userMsgs[0]).toMatchObject({
      phase: "build",
      round: 1,
      content: "Keep this key point\nwith a second line",
    });
  });

  it("adds no transcript entry when feedback is whitespace-only", () => {
    let state = makeRoundDoneState("build_round_done");
    const trimmed = "   \n\t  ".trim();
    if (trimmed) {
      state = debateReducer(state, {
        type: "ADD_USER_MESSAGE",
        content: trimmed,
        phase: "build",
        round: state.currentRound,
      });
    }
    state = debateReducer(state, { type: "BUILD_DONE" });

    expect(state.phase).toBe("built");
    expect(state.transcript.filter((m) => m.agentRole === "user")).toHaveLength(0);
  });

  it("appends demolish feedback once on early finish and does not duplicate on retry", () => {
    let state = makeRoundDoneState("demolish_round_done");
    const trimmed = "Final rebuttal note\nline 2".trim();

    if (trimmed && state.phase === "demolish_round_done") {
      state = debateReducer(state, {
        type: "ADD_USER_MESSAGE",
        content: trimmed,
        phase: "demolish",
        round: state.currentRound,
      });
    }
    state = debateReducer(state, { type: "START_REPORT" });
    expect(state.phase).toBe("reporting");
    expect(state.transcript.filter((m) => m.agentRole === "user")).toHaveLength(1);

    // Simulate report failure and manual retry: phase is no longer demolish_round_done
    state = debateReducer(state, {
      type: "SET_ERROR",
      error: { code: "model_error", message: "boom", retryable: true },
    });
    if (trimmed && (state.phase as string) === "demolish_round_done") {
      state = debateReducer(state, {
        type: "ADD_USER_MESSAGE",
        content: trimmed,
        phase: "demolish",
        round: state.currentRound,
      });
    }
    state = debateReducer(state, { type: "START_REPORT" });
    expect(state.transcript.filter((m) => m.agentRole === "user")).toHaveLength(1);
  });
});
