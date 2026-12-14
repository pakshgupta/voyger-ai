/** Shapes of the planner run API (`/planner/runs`). */

export interface PlanActivity {
  /** Wall-clock time as written by the planner, e.g. "09:30". */
  time: string;
  title: string;
  description: string;
  /** Null when Voyager has no estimate. */
  estimatedCost?: number | null;
  /**
   * The listed venue (restaurant or place in the run's options) the server
   * verified this activity is at. Null: checked, and not a listed venue.
   * Missing: a plan from before venues were checked.
   */
  venueId?: string | null;
}

/** How many of a plan's activities the server matched to live listings. */
export interface PlanGrounding {
  verified: number;
  repaired: number;
  invalidIds: number;
  /** Meals not at a listed restaurant (shown as not verified). */
  unlistedMeals: number;
  total: number;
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
  /** Step 1: how to get there; see `travelStep`. */
  | "awaiting_travel"
  /** Step 2: where to stay; see `stayStep`. */
  | "awaiting_stay"
  /** The budget can't cover the trip; see `feasibility`. */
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
  /** Opens the place on OpenStreetMap. */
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
  /** Opens the place on OpenStreetMap. */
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
  /** Opens the place on OpenStreetMap. */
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

/** One stretch of the journey: "Train Mumbai to Dehradun". */
export interface TravelLeg {
  mode:
    | "flight"
    | "train"
    | "bus"
    | "cab"
    | "shared_taxi"
    | "own_vehicle"
    | "ferry"
    | "local";
  from: string;
  to: string;
  /** Arrival airport (IATA) or station code, checked against real hubs. */
  hubCode?: string;
  hours: number;
  note?: string;
  railClass?: "SL" | "CC" | "3A" | "2A" | "1A";
  /** This leg, whole group, both directions. */
  fareLow?: number;
  fareHigh?: number;
  /**
   * "railways": the Indian Railways fare table; "live": airlines' current
   * fares; "estimate": Voyager's estimate.
   */
  fareBasis?: "railways" | "live" | "estimate";
}

export type TravelMode = "flight" | "train" | "bus" | "own_vehicle" | "cab";

/**
 * A way there and back, door to door. Fares are Voyager's estimates for the
 * whole group, round trip; budgets are checked against the high end.
 */
export interface TravelOption {
  id: string;
  mode: TravelMode;
  title: string;
  legs: TravelLeg[];
  hoursOneWay: number;
  fareLow: number;
  fareHigh: number;
  why: string;
  caveats: string[];
  recommended: boolean;
  /** Real non-stop schedules for the outbound flight, when found. */
  flights?: FlightOption[];
}

export interface Hub {
  code?: string;
  name: string;
  km: number;
}

export interface GettingThere extends OptionSection<TravelOption> {
  /** "Mussoorie has no airport or railway station; the gateway is Dehradun..." */
  headline?: string;
  chosenId?: string;
  hubs?: { airports: Hub[]; stations: Hub[] };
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
  /** Ways there and back with estimated fares (missing on older trips). */
  travel?: GettingThere;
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
  /** The least a day costs one person for meals and local travel. */
  costFloor?: { dailyPerPerson: number };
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
  /** The way there the plan is built around; null means Voyager's pick. */
  travelId?: string | null;
  /**
   * The last background step failed. With a draft present this was a failed
   * revision, and the previous draft can still be saved.
   */
  error?: PlanRunError;
  /** Why the plan could not be produced (only when status is "failed"). */
  issues: string[];
  /** Venue checks on the current draft; null before one exists. */
  grounding?: PlanGrounding | null;
  /** How many drafts the planner has produced so far. */
  generations: number;
  result: SavedTrip | null;
  /** Set while status is "awaiting_budget". */
  feasibility?: Feasibility;
  /** The stay the traveler chose at step 2; null lets Voyager choose. */
  stayId?: string | null;
  /** Set while status is "awaiting_travel". */
  travelStep?: TravelStep;
  /** Set while status is "awaiting_stay". */
  stayStep?: StayStep;
}

export interface TravelChoice {
  option: TravelOption;
  /** The leanest trip going this way; null without a budget. */
  minimum: number | null;
  fits: boolean | null;
}

export interface TravelStep {
  type: "travel_choice";
  headline?: string;
  budget: number | null;
  choices: TravelChoice[];
  suggestedId?: string;
  /** No way there fits the budget. */
  impossible: boolean;
}

export interface StayChoice {
  id: string;
  name: string;
  category?: HotelOption["category"];
  rating?: number;
  reviewCount?: number;
  photoUrl?: string;
  centreKm?: number;
  nightly?: number;
  stay?: number;
  /** Left for meals, tickets and local travel after travel and this stay. */
  leftForDays?: number;
  perPersonPerDay?: number;
  fits: boolean | null;
}

export interface StayStep {
  type: "stay_choice";
  budget: number | null;
  nights: number;
  travel?: { id: string; title: string; fareHigh: number };
  afterTravel: number | null;
  choices: StayChoice[];
  suggestedId?: string;
}

export interface StayAnswer {
  proceed: boolean;
  /** Null lets Voyager choose. */
  hotelId?: string | null;
}

export interface CostLine {
  kind: "travel" | "stay" | "daily";
  label: string;
  amount: number;
  detail: string;
}

/** A change that would make the trip fit. */
export type FeasibilityFix =
  | { kind: "travel"; travelId: string; title: string; minimum: number }
  | { kind: "raise_budget"; budget: number }
  | { kind: "shorter"; days: number; minimum: number }
  | { kind: "budget_stay" };

/**
 * Why the budget can't cover the trip, found before any plan is drafted:
 * the least it can cost, line by line, and what would make it fit.
 */
export interface Feasibility {
  budget: number;
  nights: number;
  days: number;
  travelers: number;
  travelId?: string;
  lines: CostLine[];
  minimum: number;
  fits: boolean;
  shortBy: number;
  reasons: string[];
  fixes: FeasibilityFix[];
}

export interface BudgetAnswer {
  proceed: boolean;
  /** Go on with this way there (it must fit the budget). */
  travelId?: string;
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

/**
 * An unfinished run, from `GET /planner/runs/active`: one started in a tab
 * that was closed, or on another device, that can be picked up again.
 */
export interface PlanRunSummary {
  runId: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  /** The request it was started with; null for runs from before this was kept. */
  request: StartPlanBody["request"] | null;
  currency: string | null;
  /** Voyager is working on it right now. */
  running: boolean;
  updatedAt: string;
}

/** Server limit on drafts per run (MAX_PLAN_GENERATIONS in the API). */
export const MAX_GENERATIONS = 3;
