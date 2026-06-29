import { StaticImageData } from "next/image";

export type MemoryView = "timeline" | "gallery" | "map" | "collections";

export type TripMood = "joy" | "comfort" | "wonder" | "adventure" | "peaceful";

export interface MemoryOverviewStats {
  trips: number;

  memories: number;

  countries: number;
}

export interface TripCard {
  id: string;

  title: string;

  city: string;

  country: string;

  startDate: string;

  endDate: string;

  coverImage: StaticImageData;

  memoryCount: number;

  favorite: boolean;

  summary: string;

  mood: TripMood;

  aiSummary: string;

  tags: string[];
}

export interface MemoryYearGroup {
  year: number;

  trips: TripCard[];
}

export interface MemoryResponse {
  stats: MemoryOverviewStats;

  years: MemoryYearGroup[];
}

export interface InfiniteMemoryResponse {
  items: MemoryYearGroup[];

  nextCursor: string | null;

  hasNextPage: boolean;
}
