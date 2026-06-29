import { AgentProgress } from "../ai/agent";

export interface PlannerState {
  destination: string;

  travelers: number;

  budget: number;

  startDate: string;

  endDate: string;

  travelStyles: string[];
}

export interface PlannerProgress {
  overallProgress: number;

  agents: AgentProgress[];
}
