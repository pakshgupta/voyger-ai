import { ISODateString, UUID } from "@/types";

import { AgentType } from "../ai/agent";
import { Budget } from "./budget";
import { Destination } from "./destination";
import { Itinerary } from "./itinerary";
import { WeatherSnapshot } from "./weather";

export type JourneyStatus =
  | "draft"
  | "planning"
  | "upcoming"
  | "ongoing"
  | "completed"
  | "cancelled";

export interface JourneyPlanning {
  completion: number;

  completedAgents: AgentType[];

  pendingAgents: AgentType[];
}

export interface Journey {
  id: UUID;

  title: string;

  coverImage: string;

  status: JourneyStatus;

  destination: Destination;

  startDate: ISODateString;

  endDate: ISODateString;

  duration: number;

  travelers: number;

  countdownDays: number;

  travelStyles: string[];

  weather: WeatherSnapshot;

  budget: Budget;

  itinerary: Itinerary;

  planning: JourneyPlanning;

  createdAt: ISODateString;

  updatedAt: ISODateString;
}
