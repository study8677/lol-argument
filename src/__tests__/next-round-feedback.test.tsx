import { act, createRef, useImperativeHandle } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { initialState, useDebate } from "@/hooks/useDebate";
import { loadState, saveState, serializeEvent } from "@/lib/protocol";
import type { Phase, TurnRequest } from "@/types";

let root: Root;
const debate = createRef<ReturnType<typeof useDebate>>();

function Harness() {
  const current = useDebate();
  useImperativeHandle(debate, () => current);
  return null;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(document.createElement("div"));
});

afterEach(() => {
  act(() => root.unmount());
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

async function continueRound(phase: Phase, feedback: string) {
  const requests: TurnRequest[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    const request: TurnRequest = JSON.parse(String(init.body));
    requests.push(request);
    return new Response(serializeEvent({ type: "agent_done", fullContent: request.agentRole }));
  }));

  saveState({
    ...initialState,
    phase: phase === "build" ? "build_round_done" : "demolish_round_done",
    opinion: "Test opinion",
    currentRound: 1,
    transcript: [{
      id: "previous", phase, round: 1, timestamp: 1, content: "Previous turn",
      agentRole: phase === "build" ? "synthesizer" : "deconstructor",
    }],
  });
  act(() => root.render(<Harness />));
  expect(fetch).not.toHaveBeenCalled();
  await act(async () => { await debate.current!.continueNextRound(feedback); });
  expect(fetch).toHaveBeenNthCalledWith(1, "/api/debate/turn", expect.objectContaining({ method: "POST" }));
  expect(requests).toHaveLength(4);
  expect(debate.current!.state.phase).toBe(`${phase}_round_done`);
  expect(loadState()?.transcript).toEqual(debate.current!.state.transcript);
  return requests;
}

it.each(["build", "demolish"] as const)("sends feedback from the first %s turn onward", async (phase) => {
  const requests = await continueRound(phase, "  First line\nSecond line  ");
  const transcript = debate.current!.state.transcript;
  const feedback = transcript.filter((message) => message.agentRole === "user");
  expect(feedback).toEqual([
    expect.objectContaining({ phase, round: 1, content: "First line\nSecond line" }),
  ]);
  expect(requests[0].transcript).toEqual([transcript[0], ...feedback]);
  for (const request of requests) {
    expect(request).toMatchObject({ phase, round: 2 });
    expect(request.transcript.filter((message) => message.agentRole === "user")).toEqual(feedback);
  }
});

it("skips blank feedback in both the requests and the saved transcript", async () => {
  const requests = await continueRound("build", " \n ");
  for (const { transcript } of [...requests, debate.current!.state]) {
    expect(transcript.some((message) => message.agentRole === "user")).toBe(false);
  }
});
