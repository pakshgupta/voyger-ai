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

export interface MemoryBookPlace {
  id: string;

  name: string;

  category: string;

  image: StaticImageData;

  description: string;
}

export interface MemoryBookRestaurant {
  id: string;

  name: string;

  cuisine: string;

  image: StaticImageData;

  rating: number;
}

export interface MemoryBookJournal {
  id: string;

  date: string;

  title: string;

  content: string;
}

export interface MemoryBookPerson {
  id: string;

  name: string;

  avatar: StaticImageData;

  relationship: string;
}

export interface MemoryBookGalleryImage {
  id: string;

  image: StaticImageData;

  caption: string;
}

export interface MemoryBookTimelineItem {
  id: string;

  time: string;

  title: string;

  description: string;

  image: StaticImageData;
}

export interface MemoryBook {
  id: string;

  title: string;

  city: string;

  country: string;

  coverImage: StaticImageData;

  startDate: string;

  endDate: string;

  mood: string;

  memoryCount: number;

  placeCount: number;

  restaurantCount: number;

  distance: string;

  aiReflection: string;

  timeline: MemoryBookTimelineItem[];

  gallery: MemoryBookGalleryImage[];

  places: MemoryBookPlace[];

  restaurants: MemoryBookRestaurant[];

  journal: MemoryBookJournal[];

  people: MemoryBookPerson[];

  route: MemoryRouteStop[];
}

export interface MemoryRouteStop {
  id: string;

  title: string;

  subtitle: string;

  image: StaticImageData;

  latitude: number;

  longitude: number;
}
