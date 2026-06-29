import { ISODateString } from "@/types";

export type AgentType =
  | "planner"
  | "budget"
  | "flight"
  | "hotel"
  | "restaurant"
  | "weather"
  | "memory"
  | "packing"
  | "reflection"
  | "recommendation";

export type AgentStatus = "idle" | "running" | "completed" | "failed";

export interface AgentProgress {
  agent: AgentType;

  status: AgentStatus;

  progress: number;

  message: string;

  startedAt?: ISODateString;

  completedAt?: ISODateString;
}
