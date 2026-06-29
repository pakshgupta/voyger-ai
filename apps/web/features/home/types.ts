export type JourneyStatus = "planning" | "upcoming" | "traveling" | "completed";

export interface UserGreeting {
  firstName: string;
  greeting: string;
  avatar?: string;
}

export interface Destination {
  city: string;
  country: string;
  countryCode: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface WeatherSnapshot {
  temperature: number;
  condition: string;
  icon: string;
}

export interface BudgetSummary {
  currency: string;
  total: number;
  planned: number;
  spent: number;
}

export interface JourneyPlanning {
  completion: number;

  completedAgents: string[];

  pendingAgents: string[];
}

export interface Journey {
  id: string;

  title: string;

  coverImage: string;

  status: JourneyStatus;

  destination: Destination;

  startDate: string;

  endDate: string;

  duration: number;

  travelers: number;

  travelStyle: string[];

  countdownDays: number;

  weather: WeatherSnapshot;

  planning: JourneyPlanning;

  budget: BudgetSummary;

  itinerary: {
    totalDays: number;
    destinations: number;
    bookingsCompleted: number;
  };
}

export interface AIInsight {
  summary: string;

  recommendationCount: number;

  alertCount: number;

  confidence: number;
}

export interface TravelStat {
  id: string;

  label: string;

  value: string;

  icon: string;

  helper: string;
}

export interface QuickAction {
  id: string;

  title: string;

  description: string;

  href: string;

  icon: string;
}

export interface InspirationDestination {
  id: string;

  city: string;

  country: string;

  image: string;

  match: number;

  reason: string;

  bestSeason: string;

  estimatedBudget: string;
}

export interface Memory {
  id: string;

  tripTitle: string;

  location: string;

  image: string;

  date: string;

  highlight: string;

  likes: number;

  aiReflection: string;
}

export interface DashboardData {
  user: UserGreeting;

  currentJourney: Journey;

  aiInsight: AIInsight;

  stats: TravelStat[];

  quickActions: QuickAction[];

  inspirations: InspirationDestination[];

  recentMemories: Memory[];
}
