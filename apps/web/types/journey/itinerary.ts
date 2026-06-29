import { ISODateString } from "@/types";

export interface Activity {
  id: string;

  title: string;

  description?: string;

  startTime: string;

  endTime: string;

  location?: string;
}

export interface ItineraryDay {
  date: ISODateString;

  title: string;

  activities: Activity[];
}

export interface Itinerary {
  totalDays: number;

  days: ItineraryDay[];
}
