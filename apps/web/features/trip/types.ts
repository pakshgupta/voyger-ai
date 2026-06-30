import { StaticImageData } from "next/image";

export interface Weather {
  temperature: number;

  condition: string;

  icon: string;

  humidity: number;

  wind: number;
}

export interface TripBudget {
  total: number;

  spent: number;

  remaining: number;

  currency: string;
}

export interface Reservation {
  id: string;

  type: "hotel" | "flight" | "restaurant" | "activity";

  title: string;

  subtitle: string;

  time: string;

  status: "upcoming" | "completed";

  image: StaticImageData;
}

export interface AIInsight {
  title: string;

  message: string;
}

export interface TravelTip {
  id: string;

  title: string;

  description: string;
}

export interface DailyReflection {
  title: string;

  description: string;

  mood: "amazing" | "good" | "okay" | "tired";

  aiSummary: string;
}

export interface EmergencyInfo {
  police: string;

  ambulance: string;

  embassy: string;
}

export interface TimelineEvent {
  id: string;

  time: string;

  title: string;

  description: string;

  image: StaticImageData;

  completed: boolean;

  current: boolean;

  category: "transport" | "hotel" | "food" | "activity" | "shopping";

  latitude: number;

  longitude: number;
}

export interface Reservation {
  id: string;

  type: "hotel" | "flight" | "restaurant" | "activity";

  title: string;

  subtitle: string;

  image: StaticImageData;

  time: string;

  date: string;

  address: string;

  confirmationCode: string;

  status: "upcoming" | "completed";

  latitude: number;

  longitude: number;
}

export interface ActionButton {
  id: string;

  title: string;

  icon: string;

  color: string;
}

export interface TripResponse {
  title: string;

  city: string;

  country: string;

  coverImage: StaticImageData;

  currentDay: number;

  totalDays: number;

  weather: Weather;

  budget: TripBudget;

  timeline: TimelineEvent[];

  reservations: Reservation[];

  ai: AIInsight;

  tips: TravelTip[];

  emergency: EmergencyInfo;

  reflection: DailyReflection;

  actions: ActionButton[];
}
