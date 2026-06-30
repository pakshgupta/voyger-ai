import { StaticImageData } from "next/image";

export interface PlannerHero {
  title: string;

  subtitle: string;

  searchPlaceholder: string;
}

export interface DreamDestination {
  id: string;

  title: string;

  country: string;

  coverImage: StaticImageData;

  tagline: string;

  description: string;

  bestMonths: string[];

  estimatedBudget: {
    currency: string;

    amount: number;

    formatted: string;
  };

  duration: string;
}

export interface AIIntroduction {
  title: string;

  message: string;
}

export interface InspirationImage {
  id: string;

  image: StaticImageData;

  title: string;
}

export interface TravelDNAInsight {
  title: string;

  description: string;

  percentage: number;
}

export interface BudgetStoryData {
  title: string;

  amount: string;

  description: string;

  highlights: string[];
}

export interface JourneyMoment {
  id: string;

  title: string;

  description: string;

  period: "Morning" | "Late Morning" | "Afternoon" | "Golden Hour" | "Evening";

  image: StaticImageData;

  duration: string;
}

export interface Experience {
  id: string;

  title: string;

  subtitle: string;

  image: StaticImageData;
}

export interface StayRecommendation {
  id: string;

  name: string;

  location: string;

  image: StaticImageData;

  rating: number;

  nights: number;

  description: string;
}

export interface FlightPreview {
  airline: string;

  flightNumber: string;

  from: string;

  to: string;

  departure: string;

  arrival: string;

  seat: string;

  gate: string;
}

export interface FoodMoment {
  id: string;

  title: string;

  subtitle: string;

  image: StaticImageData;

  description: string;
}

export interface PackingSuggestion {
  weather: string;

  temperature: number;

  items: string[];
}

export interface PlannerEnding {
  happinessScore: number;

  title: string;

  description: string;

  cta: string;
}

export interface PlannerResponse {
  hero: PlannerHero;

  destination: DreamDestination;

  ai: AIIntroduction;

  inspiration: InspirationImage[];

  travelDNA: TravelDNAInsight[];

  budget: BudgetStoryData;

  journey: JourneyMoment[];

  experiences: Experience[];

  stay: StayRecommendation;

  flight: FlightPreview;

  food: FoodMoment[];

  packing: PackingSuggestion;

  ending: PlannerEnding;
}
