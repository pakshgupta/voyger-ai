/** Shapes of the planner run API (`/planner/runs`). */

export interface PlanActivity {
  /** Wall-clock time as written by the planner, e.g. "09:30". */
  time: string;
  title: string;
  description: string;
  /** Null when Voyager has no estimate. */
  estimatedCost?: number | null;
}

export interface PlanDay {
  day: number;
  title: string;
  summary: string;
  activities: PlanActivity[];
}

export interface PlanStay {
  /** Exactly a name from the stay options. */
  name: string;
  reason: string;
  /**
   * Voyager's estimate of a night, for a place without a listed price
   * (hostels, guest houses). Null or absent when the price is listed.
   */
  estimatedNightly?: number | null;
}

export interface Plan {
  tripTitle: string;
  destination: string;
  summary: string;
  /** The hotel Voyager recommends as the base (null if none were found). */
  stay?: PlanStay | null;
  itinerary: PlanDay[];
  estimatedBudget?: number | null;
  travelTips: string[];
  packingHighlights: string[];
}

export type PlanRunStatus =
  | "drafting"
  /** The budget can't cover the cheapest stay; see `budgetWarning`. */
  | "awaiting_budget"
  | "awaiting_approval"
  | "approved"
  | "saved"
  | "rejected"
  | "failed"
  /** No plan could be produced; see `error`. */
  | "error";

/** What Voyager is doing while status is "drafting". */
export type PlanStage =
  "finding_options" | "drafting" | "checking" | "review" | "saving";

export type SectionStatus = "ok" | "empty" | "unavailable" | "needs_origin";

export interface OptionSection<T> {
  status: SectionStatus;
  items: T[];
  note?: string;
  links?: { label: string; url: string }[];
}

export interface HotelOption {
  id: string;
  name: string;
  /** Hotels list prices; hostels and guest houses usually don't. */
  category?: "hotel" | "hostel" | "guest_house";
  rating?: number;
  reviewCount?: number;
  /** A listing price as shown by the provider; not a quote. */
  priceDisplay?: string;
  price?: { currency: string; total: string };
  /** The listed nightly price as a number in the trip currency. */
  nightlyPrice?: number;
  /** `nightlyPrice` was converted from the listing's currency. */
  priceConverted?: boolean;
  /** A key-free image URL, when the provider has one. */
  photoUrl?: string;
  /** Opens the place on Google Maps. */
  mapsUrl?: string;
  /** For the trip map; missing when the venue couldn't be located. */
  latitude?: number;
  longitude?: number;
  /** Straight-line km from the destination's centre, when known. */
  centreKm?: number;
  source: string;
}

export interface RestaurantOption {
  id: string;
  name: string;
  rating?: number;
  reviewCount?: number;
  /** 1 (cheap) to 4 (fine dining). */
  priceLevel?: number;
  cuisines?: string[];
  address?: string;
  /** A key-free image URL, when the provider has one. */
  photoUrl?: string;
  /** Opens the place on Google Maps. */
  mapsUrl?: string;
  /** For the trip map; missing when the venue couldn't be located. */
  latitude?: number;
  longitude?: number;
  source: string;
}

export interface PlaceOption {
  id: string;
  name: string;
  rating?: number;
  reviewCount?: number;
  types?: string[];
  address?: string;
  /** A key-free image URL, when the provider has one. */
  photoUrl?: string;
  /** Opens the place on Google Maps. */
  mapsUrl?: string;
  /** For the trip map; missing when the venue couldn't be located. */
  latitude?: number;
  longitude?: number;
  source: string;
}

export interface FlightOption {
  id: string;
  airline?: string;
  flightNumber?: string;
  origin: string;
  destination: string;
  departureAt?: string;
  arrivalAt?: string;
  duration?: string;
  stops?: number;
  price?: number;
  currency?: string;
  source: string;
}

export interface WeatherDay {
  /** yyyy-MM-dd */
  date: string;
  /** °C */
  tempMax: number;
  tempMin: number;
  precipitation?: number;
  precipitationChance?: number;
  /** WMO weather code. */
  code: number;
}

export interface WeatherOutlook extends OptionSection<WeatherDay> {
  /** A real forecast, or the same dates last year as a guide. */
  basis?: "forecast" | "last_year";
}

export interface TripOptions {
  hotels: OptionSection<HotelOption>;
  restaurants: OptionSection<RestaurantOption>;
  places: OptionSection<PlaceOption>;
  flights: OptionSection<FlightOption>;
  /** Missing on runs started before weather existed. */
  weather?: WeatherOutlook;
  /**
   * The destination's own currency and today's ECB rate from the trip
   * currency, when they differ.
   */
  local?: LocalCurrency;
  /** Getting there: from where, how, and roughly how far by road. */
  journey?: {
    from: string;
    to: string;
    mode: "own_vehicle" | "bus" | "train" | "flight" | "unsure";
    /** Straight-line distance, rounded; null when a place wasn't found. */
    straightKm: number | null;
  };
}

export interface LocalCurrency {
  currency: string;
  /** Units of `currency` per one unit of the trip currency. */
  rate: number;
}

/** Venues the traveler chose, to compare and rebuild the plan around. */
export interface PlanPicks {
  hotelId?: string | null;
  restaurantIds: string[];
  placeIds: string[];
}

export interface PlanRunError {
  statusCode: number;
  message: string;
}

export interface SavedTrip {
  tripId: string;
  stayId: string;
  status: string;
  totalDays: number;
  totalActivities: number;
}

export interface PlanRun {
  runId: string;
  status: PlanRunStatus;
  stage: PlanStage;
  plan: Plan | null;
  /** Live hotels, restaurants, places and flights for this trip. */
  options: TripOptions | null;
  /** What the plan was last rebuilt around. */
  picks?: PlanPicks | null;
  /**
   * The last background step failed. With a draft present this was a failed
   * revision, and the previous draft can still be saved.
   */
  error?: PlanRunError;
  /** Why the plan could not be produced (only when status is "failed"). */
  issues: string[];
  /** How many drafts the planner has produced so far. */
  generations: number;
  result: SavedTrip | null;
  /** Set while status is "awaiting_budget". */
  budgetWarning?: BudgetWarning;
}

/** Why the budget can't work, found before any plan is drafted. */
export interface BudgetWarning {
  budget: number;
  nights: number;
  days: number;
  stayType: "hotel" | "budget";
  /** The cheapest stay with a listed price. */
  cheapest: { name: string; nightly: number; stay: number; centreKm?: number };
}

export type PlanDecision =
  | { approved: true }
  | { approved: false; feedback?: string; picks?: PlanPicks };

export interface StartPlanBody {
  request: {
    destination: string;
    /** The traveler's own name for the trip; Voyager names it otherwise. */
    tripName?: string;
    startDate: string;
    endDate: string;
    travelers: number;
    interests: string[];
    budget?: number;
    /** Where the trip starts (city, or an airport when flying). */
    origin?: string;
    travelMode?: "own_vehicle" | "bus" | "train" | "flight" | "unsure";
    stayType?: "hotel" | "budget" | "none";
  };
  currency: string;
}

/** Server limit on drafts per run (MAX_PLAN_GENERATIONS in the API). */
export const MAX_GENERATIONS = 3;
