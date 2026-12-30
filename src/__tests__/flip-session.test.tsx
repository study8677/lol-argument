import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { initialState, useDebate } from "@/hooks/useDebate";
import { loadState, saveState } from "@/lib/protocol";
import type { DebateState } from "@/types";

const built: DebateState = {
  ...initialState,
  phase: "built",
  opinion: "Test opinion",
  rounds: 5,
  transcript: [{
    id: "build-5-synthesizer", agentRole: "synthesizer", phase: "build",
    round: 5, content: "Final argument", timestamp: 1,
  }],
};

function Debate() {
  const { state, triggerFlip } = useDebate();
  return <button onClick={triggerFlip}>{state.phase}</button>;
}

let root: Root;
function mount() {
  const container = document.createElement("div");
  root = createRoot(container);
  act(() => root.render(<StrictMode><Debate /></StrictMode>));
  return container.querySelector("button")!;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", vi.fn());
  saveState(built);
});

afterEach(() => {
  act(() => root.unmount());
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("waits for the flip animation, then waits for the user to start rebuttal", () => {
  const button = mount();
  act(() => button.click());
  act(() => { vi.advanceTimersByTime(1499); });
  expect(button.textContent).toBe("flipping");
  act(() => { vi.advanceTimersByTime(1); });
  expect(button.textContent).toBe("ready_to_demolish");
  expect(loadState()).toEqual({ ...built, phase: "ready_to_demolish" });
  expect(fetch).not.toHaveBeenCalled();
});

it("recovers a reload during the flip without replaying turns on remount", () => {
  const button = mount();
  act(() => button.click());
  act(() => { vi.advanceTimersByTime(500); });
  expect(loadState()?.phase).toBe("flipping");
  act(() => root.unmount());
  expect(vi.getTimerCount()).toBe(0);

  expect(mount().textContent).toBe("ready_to_demolish");
  expect(loadState()).toEqual({ ...built, phase: "ready_to_demolish" });
  act(() => root.unmount());
  expect(mount().textContent).toBe("ready_to_demolish");
  act(() => { vi.advanceTimersByTime(3000); });
  expect(loadState()).toEqual({ ...built, phase: "ready_to_demolish" });
  expect(fetch).not.toHaveBeenCalled();
});
