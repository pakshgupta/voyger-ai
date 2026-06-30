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

export interface PlannerResponse {
  hero: PlannerHero;

  destination: DreamDestination;

  ai: AIIntroduction;

  inspiration: InspirationImage[];

  travelDNA: TravelDNAInsight[];

  budget: BudgetStoryData;
}
