import type { MemorySummary, MemoryType } from "@/features/home/types";

export type { MemoryType };

export interface Memory extends MemorySummary {
  source: "user" | "ai" | "vision" | "trip" | "reflection";
  importance: "low" | "medium" | "high" | "very_high";
}

export interface CreateMemoryBody {
  type: MemoryType;
  /** The API forces `user` for anything created here; sent for the schema. */
  source: "user";
  observation: string;
  tags: string[];
  tripId?: string;
  /** A place (plan) on that trip the memory is about. */
  activityId?: string;
}

export type ReflectionMood =
  | "RELAXED"
  | "ADVENTUROUS"
  | "CULTURAL"
  | "ROMANTIC"
  | "LUXURY"
  | "FAMILY"
  | "BUSINESS"
  | "SPIRITUAL"
  | "NATURE"
  | "FOOD"
  | "UNKNOWN";

/** A reflection draft from Voyager, or the fields of one being saved. */
export interface ReflectionDraft {
  title: string;
  summary: string;
  mood: ReflectionMood;
  highlights: string[];
  recommendations: string[];
  observations: string[];
}

export interface Reflection extends ReflectionDraft {
  _id: string;
  tripId: string;
  rating: number | null;
  generatedBy: "user" | "ai";
  createdAt: string;
}

export interface DraftReflectionBody {
  tripId: string;
  notes: string;
  rating?: number;
}

export interface SaveReflectionBody extends ReflectionDraft {
  tripId: string;
  rating?: number;
  generatedBy: "user" | "ai";
}
