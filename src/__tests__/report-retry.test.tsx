import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { initialState, useDebate } from "@/hooks/useDebate";

vi.mock("@/hooks/useAgentStream", () => ({
  useAgentStream: () => ({
    streamAgentTurn: (_request: unknown, _key: unknown, callbacks: { onDone: (text: string) => void }) =>
      callbacks.onDone("Offline response"),
  }),
}));
vi.mock("@/hooks/useApiKey", () => ({ useApiKey: () => ({ apiKey: "" }) }));
vi.mock("@/hooks/useSettings", () => ({ useSettings: () => ({ settings: {} }) }));

it("keeps the debate and retries the same report once per attempt", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const fetch = vi.fn()
    .mockResolvedValueOnce(new Response("busy", { status: 503 }))
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(new Response("bad JSON"))
    .mockResolvedValueOnce(Response.json({ conclusion: "done" }));
  vi.stubGlobal("fetch", fetch);
  const root = createRoot(document.createElement("div"));
  let debate!: ReturnType<typeof useDebate>;
  function Probe() {
    const current = useDebate();
    useEffect(() => { debate = current; });
    return null;
  }
  try {
    await act(async () => root.render(<Probe />));
    const completed = { ...initialState, opinion: "Example", phase: "demolished" as const };
    act(() => debate.dispatch({ type: "RESTORE", state: completed }));
    for (let i = 1; i <= 4; i++) {
      await act(async () => {
        await Promise.all([debate.generateReportFromTranscript(), debate.generateReportFromTranscript()]);
      });
      expect(fetch).toHaveBeenCalledTimes(i);
      expect(fetch.mock.calls[i - 1][1].body).toEqual(fetch.mock.calls[0][1].body);
      expect(debate.state.transcript).toEqual(completed.transcript);
      if (i < 4) {
        expect(debate.state.phase).toBe("demolished");
        expect(debate.state.error?.retryable).toBe(true);
      }
    }
    expect(debate.state.phase).toBe("complete");
    expect(debate.state.error).toBeNull();
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    sessionStorage.clear();
  }
});

it("automatically reports the final turn once and recovers after a failed request", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const fetch = vi.fn()
    .mockResolvedValueOnce(new Response("busy", { status: 503 }))
    .mockResolvedValueOnce(Response.json({ conclusion: "done" }));
  vi.stubGlobal("fetch", fetch);
  const root = createRoot(document.createElement("div"));
  let debate!: ReturnType<typeof useDebate>;
  function Probe() {
    const current = useDebate();
    useEffect(() => { debate = current; });
    return null;
  }
  try {
    await act(async () => root.render(<Probe />));
    act(() => debate.dispatch({
      type: "RESTORE",
      state: { ...initialState, opinion: "Example", phase: "ready_to_demolish", mode: "auto", rounds: 1 },
    }));
    await act(async () => { await debate.startDemolish(); });
    expect(fetch).toHaveBeenCalledTimes(1);
    const first = JSON.parse(fetch.mock.calls[0][1].body);
    expect(first.transcript.length).toBeGreaterThan(0);
    expect(first.transcript).toEqual(debate.state.transcript);
    expect(debate.state.phase).toBe("demolished");
    expect(debate.state.error?.retryable).toBe(true);
    await act(async () => { await debate.generateReportFromTranscript(); });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual(first);
    expect(debate.state.phase).toBe("complete");
    expect(debate.state.error).toBeNull();
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    sessionStorage.clear();
  }
});
