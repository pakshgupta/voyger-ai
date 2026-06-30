import { StaticImageData } from "next/image";

export interface OAuthProvider {
  id: string;

  name: string;

  icon: StaticImageData;
}

export interface PersonalityOption {
  id: string;

  title: string;

  description: string;

  image: StaticImageData;
}

export interface DestinationOption {
  id: string;

  name: string;

  image: StaticImageData;
}

export interface GoalOption {
  id: string;

  title: string;
}

export type TravelRhythm = "slow" | "balanced" | "fast";

export type OnboardingStep =
  | "name"
  | "personality"
  | "rhythm"
  | "destinations"
  | "goals"
  | "welcome"
  | "loading";

export interface OnboardingState {
  name: string;

  personality: string[];

  destinations: string[];

  goals: string[];

  rhythm?: TravelRhythm;
}
