import type { AgentMessage, Phase } from "@/types";

export const AGENTS_PER_ROUND = 4;

export function countCompletedAgentTurns(
  transcript: AgentMessage[],
  phase: Phase
): number {
  return transcript.filter(
    (message) => message.phase === phase && message.agentRole !== "user"
  ).length;
}

export function getPhaseProgress(
  transcript: AgentMessage[],
  phase: Phase,
  rounds: number
) {
  const completedTurns = countCompletedAgentTurns(transcript, phase);
  const totalTurns = rounds * AGENTS_PER_ROUND;
  const progress = totalTurns > 0 ? (completedTurns / totalTurns) * 100 : 0;

  return {
    completedTurns,
    totalTurns,
    progress,
  };
}