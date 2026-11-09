import type { AirportHub, StationHub } from './hubs';
import type { Journey, StayType, TravelMode } from './journey';

/**
 * What a traveler can choose from for a trip, gathered from live travel data
 * (Amadeus, Google, Foursquare, Tripadvisor). These are suggestions to compare,
 * not bookings: prices are indicative and availability is not guaranteed.
 */

export type SectionStatus =
  /** Results returned. */
  | 'ok'
  /** The provider answered but found nothing. */
  | 'empty'
  /** Every provider for this section failed or timed out. */
  | 'unavailable'
  /** Flights need to know where the traveler is flying from. */
  | 'needs_origin';

export interface OptionSection<T> {
  status: SectionStatus;
  items: T[];
  /** A short, user-facing explanation for any status other than "ok". */
  note?: string;
  /** Where to look instead when live results aren't available. */
  links?: { label: string; url: string }[];
}

export interface HotelOption {
  id: string;
  name: string;
  /** Hotels have listed prices; hostels and guest houses usually don't. */
  category?: 'hotel' | 'hostel' | 'guest_house';
  rating?: number;
  reviewCount?: number;
  /** A listing price as shown by the provider (e.g. "$120"); not a quote. */
  priceDisplay?: string;
  /** A bookable offer price, when the provider returns one. */
  price?: { currency: string; total: string };
  /** `priceDisplay` as a number in the trip currency, for comparisons. */
  nightlyPrice?: number;
  /** `nightlyPrice` was converted from the listing currency (ECB rate). */
  priceConverted?: boolean;
  /** A key-free image URL, when the provider has one. */
  photoUrl?: string;
  /** Opens the place on Google Maps (search by name and destination). */
  mapsUrl: string;
  /** For the trip map; missing when the venue couldn't be located. */
  latitude?: number;
  longitude?: number;
  /** Straight-line km from the destination's centre, when both are known. */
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
  /** Opens the place on Google Maps (search by name and destination). */
  mapsUrl: string;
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
  /** Opens the place on Google Maps (search by name and destination). */
  mapsUrl: string;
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
  /** ISO 8601 duration, e.g. "PT7H30M". */
  duration?: string;
  stops?: number;
  price?: number;
  currency?: string;
  source: string;
}

/** One stretch of a journey: "Train Mumbai to Dehradun", "Cab to Mussoorie". */
export interface TravelLeg {
  mode:
    | 'flight'
    | 'train'
    | 'bus'
    | 'cab'
    | 'shared_taxi'
    | 'own_vehicle'
    | 'ferry'
    | 'local';
  from: string;
  to: string;
  /** Arrival airport (IATA) or station code, checked against real hubs. */
  hubCode?: string;
  hours: number;
  note?: string;
  /** Train legs: the class the fare is for. */
  railClass?: 'SL' | 'CC' | '3A' | '2A' | '1A';
  /** This leg, whole group, both directions, trip currency. */
  fareLow?: number;
  fareHigh?: number;
  /**
   * `railways`: calculated from the official Indian Railways fare table.
   * `live`: what airlines are selling now (Duffel), at search time.
   * `estimate`: Voyager's estimate (buses, cabs, flights without live fares).
   */
  fareBasis?: 'railways' | 'live' | 'estimate';
}

/**
 * A way of getting there and back, door to door. Fares are estimates (no
 * fares API covers these routes), always shown as a range; budgets are
 * checked against the high end.
 */
export interface TravelOption {
  id: string;
  mode: 'flight' | 'train' | 'bus' | 'own_vehicle' | 'cab';
  title: string;
  /** One way, in order; the return mirrors it. */
  legs: TravelLeg[];
  hoursOneWay: number;
  /** Whole group, round trip, trip currency. */
  fareLow: number;
  fareHigh: number;
  why: string;
  caveats: string[];
  /** Voyager's value-for-money pick. */
  recommended: boolean;
  /** Real non-stop schedules for the outbound flight, when found. */
  flights?: FlightOption[];
}

export interface GettingThere extends OptionSection<TravelOption> {
  /** "Mussoorie has no airport or railway station; the gateway is Dehradun..." */
  headline?: string;
  /** The option the plan is built around (the traveler's choice, else Voyager's). */
  chosenId?: string;
  /** The real airports and stations near the destination that were considered. */
  hubs?: { airports: AirportHub[]; stations: StationHub[] };
}

export interface WeatherDay {
  /** yyyy-MM-dd */
  date: string;
  /** °C */
  tempMax: number;
  tempMin: number;
  /** mm of rain/snow over the day. */
  precipitation?: number;
  /** 0-100, forecasts only. */
  precipitationChance?: number;
  /** WMO weather code (0 clear ... 95+ thunderstorm). */
  code: number;
}

export interface WeatherOutlook extends OptionSection<WeatherDay> {
  /**
   * `forecast`: a real forecast for these dates (within ~2 weeks).
   * `last_year`: what the same dates were like last year, as a guide.
   */
  basis?: 'forecast' | 'last_year';
}

export interface TripOptions {
  hotels: OptionSection<HotelOption>;
  restaurants: OptionSection<RestaurantOption>;
  places: OptionSection<PlaceOption>;
  flights: OptionSection<FlightOption>;
  /** Door-to-door ways there and back, with estimated fares. */
  travel?: GettingThere;
  weather: WeatherOutlook;
  /**
   * The destination's own currency and today's rate from the trip currency,
   * when they differ (for "about X in local money"). Absent otherwise.
   */
  local?: { currency: string; rate: number };
  /** Getting there: from where, how, and roughly how far by road. */
  journey?: Journey;
  /**
   * The least a day costs one person for meals and local travel at the
   * destination, in the trip currency. For judging whether a budget can work.
   */
  costFloor?: { dailyPerPerson: number };
}

export interface OptionsRequest {
  destination: string;
  /** yyyy-MM-dd */
  startDate: string;
  endDate: string;
  travelers: number;
  currency: string;
  /** Where the traveler starts (city, airport or IATA code). */
  origin?: string;
  travelMode?: TravelMode;
  stayType?: StayType;
  /** Whole-trip budget in `currency`, when given. */
  budget?: number;
  /** For the AI call that works out the travel options. */
  userId?: string;
}
