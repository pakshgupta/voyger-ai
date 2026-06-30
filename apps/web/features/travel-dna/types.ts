import { StaticImageData } from "next/image";

export interface DNAHero {
  title: string;

  subtitle: string;

  image: StaticImageData;
}

export interface DNATrait {
  id: string;

  title: string;

  percentage: number;

  description: string;

  color: string;
}

export interface TravelStyle {
  title: string;

  score: number;
}

export interface DestinationPreference {
  id: string;

  title: string;

  image: StaticImageData;

  description: string;
}

export interface FoodPreference {
  cuisine: string;

  percentage: number;
}

export interface BudgetInsight {
  averageBudget: string;

  luxury: number;

  comfort: number;

  backpacking: number;
}

export interface AIInsight {
  id: string;

  title: string;

  description: string;
}

export interface FuturePrediction {
  id: string;

  title: string;

  description: string;
}

export interface TasteProfileData {
  cuisine: string;

  percentage: number;

  color: string;
}

export interface TravelRhythmData {
  averageBudget: string;

  luxury: number;

  comfort: number;

  backpacking: number;
}

export interface VoyagerObservation {
  id: string;

  title: string;

  description: string;
}

export interface NextChapter {
  id: string;

  destination: string;

  image: StaticImageData;

  reason: string;
}

export interface DNAEvolutionStep {
  id: string;

  year: string;

  title: string;

  subtitle: string;

  description: string;

  dominantTrait: string;

  percentage: number;
}

export interface TravelDNAResponse {
  hero: DNAHero;

  traits: DNATrait[];

  style: TravelStyle[];

  destinations: DestinationPreference[];

  food: FoodPreference[];

  budget: BudgetInsight;

  insights: AIInsight[];

  predictions: FuturePrediction[];

  taste: TasteProfileData[];

  rhythm: TravelRhythmData;

  observations: VoyagerObservation[];

  nextChapters: NextChapter[];

  evolution: DNAEvolutionStep[];
}
