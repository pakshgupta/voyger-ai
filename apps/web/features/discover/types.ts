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
}

export interface TravelWindow {
  month: string;
  averageTemperature: number;
}

export interface RecommendationFactor {
  id: string;

  title: string;

  description: string;

  score: number;
}

export interface BasedOnTrip {
  tripId: string;

  destination: string;

  travelDate: string;

  reason: string;

  coverImage: string;
}

export interface Recommendation {
  id: string;

  destination: Destination;

  title: string;

  coverImage: string;

  recommendationScore: number;

  aiConfidence: number;

  generatedReason: string;

  travelWindow: TravelWindow;

  estimatedDuration: number;

  estimatedBudget: {
    currency: string;
    amount: number;
    formatted: string;
  };

  weather: WeatherSnapshot;

  tags: string[];

  recommendationFactors: RecommendationFactor[];

  basedOnTrips: BasedOnTrip[];
}

export interface DiscoverData {
  heroRecommendation: Recommendation;

  recommendations: Recommendation[];
}
