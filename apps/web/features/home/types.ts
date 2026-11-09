/** Shapes returned by the API (`GET /trips`, `GET /memories`), JSON-serialised. */

export type TripStatus =
  | "draft"
  | "confirmed"
  | "upcoming"
  | "ongoing"
  | "completed"
  | "cancelled"
  | "archived";

export interface TripSummary {
  _id: string;
  title: string;
  /** Where the trip goes; null on trips the API couldn't place. */
  destination?: string | null;
  description: string | null;
  startDate: string;
  endDate: string;
  status: TripStatus;
  totalDays: number;
  totalTravelers: number;
  totalStays: number;
  totalActivities: number;
  /** "member": a friend's trip you joined by invite. */
  access?: "owner" | "member";
}

export type MemoryType = "semantic" | "episodic" | "procedural" | "emotional";

export interface MemorySummary {
  _id: string;
  tripId: string | null;
  type: MemoryType;
  observation: string;
  tags: string[];
  createdAt: string;
}

/** What the trip card and badges show; derived from status plus dates. */
export type TripDisplayStatus =
  | "past"
  | "planning"
  | "upcoming"
  | "traveling"
  | "completed"
  | "cancelled";
