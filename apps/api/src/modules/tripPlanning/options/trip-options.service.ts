import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import type { PlannerGrounding } from 'src/modules/ai/agents/planner/planner.prompt';
import { placeRef, restaurantRef } from '../graph/plan-grounding';
import { GettingThereAgent } from 'src/modules/ai/agents/gettingThere/gettingThere.agent';
import type { FlightProvider } from 'src/modules/ai/providers/flights/flight-provider.interface';
import type { HotelProvider } from 'src/modules/ai/providers/hotels/hotel-provider.interface';
import type { PlacesProvider } from 'src/modules/ai/providers/places/places-provider.interface';
import {
  FLIGHT_PROVIDER,
  HOTEL_PROVIDER,
  PLACES_PROVIDER,
  RESTAURANT_PROVIDER,
} from 'src/modules/ai/providers/provider.tokens';
import type { RestaurantProvider } from 'src/modules/ai/providers/restaurants/restaurant-provider.interface';
import type {
  FlightOption,
  GettingThere,
  HotelOption,
  OptionSection,
  OptionsRequest,
  PlaceOption,
  RestaurantOption,
  TripOptions,
  WeatherOutlook,
} from './trip-options.types';
import { exchangeRate, listedCurrency } from './fx';
import {
  describeWeatherCode,
  destinationCountry,
  isWetDay,
  placePosition,
  tripWeather,
} from './trip-weather';
import { VENUE_LOCATOR, type VenueLocator } from './venue-locator';
import {
  budgetAfterTravel,
  guideBudget,
  MIN_DAILY_INR,
  nightsBetween,
} from './budget';
import { localCurrencyFor } from './local-currency';
import {
  haversineKm,
  journeyFor,
  roundKm,
  journeyHours,
  type TravelMode,
} from './journey';
import { chosenTravel, gatherGettingThere } from './getting-there';

/** Per section: a slow provider must not hold up the whole plan. */
export const SECTION_TIMEOUT_MS = 25_000;
/** Travel options include a model call on top of the lookups. */
export const TRAVEL_TIMEOUT_MS = 60_000;

const HOTELS = 10;
/** Always include this many of the cheapest listed hotels. */
const CHEAPEST_HOTELS = 4;
const BUDGET_STAYS_PER_KIND = 5;
const RESTAURANTS = 12;
const PLACES = 12;
/**
 * Government rest houses are mapped as guest houses, but the public can't
 * book them (officers' and departmental guest houses, circuit houses).
 */
export const OFFICIAL_STAY =
  /\b(government|govt\.?|officers?'?|circuit house|inspection bungalow|forest rest house|pwd|survey of india|cantonment|army|air force|navy|railways? (rest|guest) house|ongc|ntpc|bsnl)\b/i;

/** Coordinates looked up per run. */
const MAX_LOOKUPS = 12;
const LOOKUP_TIMEOUT_MS = 8_000;

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
  });

  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

const unavailable = <T>(what: string): OptionSection<T> => ({
  status: 'unavailable',
  items: [],
  note: `Live ${what} aren't available right now. The plan can still be made without them.`,
});

/** An OpenStreetMap search for a named place in the destination. */
export const mapsUrl = (name: string, destination: string) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${name}, ${destination}`)}`;

/** "$271" / "₹12,450" / "€1.234" -> 271 / 12450 / 1234; ranges use the low end. */
export function parseListedPrice(display?: string): number | undefined {
  const first = /\d[\d.,\s]*/.exec(display ?? '')?.[0]?.trim();
  // Drop a cents part ("1,234.50"), then every separator.
  const digits = first?.replace(/[.,]\d{2}$/, '').replace(/[^\d]/g, '');
  const value = digits ? Number(digits) : NaN;

  return Number.isFinite(value) && value > 0 ? value : undefined;
}

const toSection = <T>(items: T[], emptyNote: string): OptionSection<T> =>
  items.length
    ? { status: 'ok', items }
    : { status: 'empty', items, note: emptyNote };

/**
 * Gathers hotels, restaurants, things to do and flights for a trip request.
 * Every section is independent and never throws: failures become an
 * `unavailable` section with a note, so a plan is never blocked by a provider.
 */
@Injectable()
export class TripOptionsService {
  private readonly logger = new Logger(TripOptionsService.name);

  constructor(
    @Inject(HOTEL_PROVIDER) private readonly hotels: HotelProvider,
    @Inject(RESTAURANT_PROVIDER)
    private readonly restaurants: RestaurantProvider,
    @Inject(PLACES_PROVIDER) private readonly places: PlacesProvider,
    @Inject(FLIGHT_PROVIDER) private readonly flights: FlightProvider,
    private readonly gettingThere: GettingThereAgent,
    @Optional()
    @Inject(VENUE_LOCATOR)
    private readonly locator?: VenueLocator,
  ) {}

  async gather(request: OptionsRequest): Promise<TripOptions> {
    const mode = request.travelMode ?? 'unsure';
    const journey = journeyFor(request.origin, request.destination, mode);

    const [hotels, restaurants, places, travel, weather, local, trip, floor] =
      await Promise.all([
        this.section('hotels', () => this.findStays(request)),
        this.section('restaurants', () => this.findRestaurants(request)),
        this.section('things to do', () => this.findPlaces(request)),
        this.section(
          'ways to get there',
          () => this.findTravel(request),
          TRAVEL_TIMEOUT_MS,
        ),
        this.section('weather', () => this.findWeather(request)),
        localCurrencyFor(request.destination, request.currency),
        journey,
        costFloorFor(request.destination, request.currency),
      ]);

    await this.locateMissing(
      [...hotels.items, ...restaurants.items, ...places.items],
      request.destination,
    );
    await this.measureFromCentre(hotels.items, request.destination);

    return {
      hotels,
      restaurants,
      places,
      flights: flightsFrom(travel, request, mode),
      travel,
      weather,
      ...(local && { local }),
      ...(trip && { journey: trip }),
      ...(floor && { costFloor: floor }),
    };
  }

  private findTravel(request: OptionsRequest): Promise<GettingThere> {
    return gatherGettingThere(
      { agent: this.gettingThere, flights: this.flights },
      request,
    );
  }

  /**
   * How far each located stay is from the destination's centre, so one out by
   * the airport isn't passed off as the obvious cheap choice.
   */
  private async measureFromCentre(hotels: HotelOption[], destination: string) {
    const centre = await placePosition(destination).catch(() => null);
    if (!centre) return;

    for (const hotel of hotels) {
      if (hotel.latitude === undefined || hotel.longitude === undefined)
        continue;

      hotel.centreKm = roundKm(
        haversineKm(centre, {
          latitude: hotel.latitude,
          longitude: hotel.longitude,
        }),
      );
    }
  }

  /**
   * Somewhere to sleep, matched to what the traveler asked for: nothing to
   * book, or hotels across the price range, plus hostels and guest houses
   * for anyone travelling on a budget.
   */
  private async findStays(
    request: OptionsRequest,
  ): Promise<OptionSection<HotelOption>> {
    if (request.stayType === 'none') {
      return notSearched("You said you don't need a place to stay.");
    }

    const budgetMinded =
      request.stayType === 'budget' || Boolean(request.budget);
    let hotelError: unknown;
    const [hotels, budgetStays] = await Promise.all([
      this.findHotels(request).catch((error: unknown) => {
        hotelError = error;
        return null;
      }),
      budgetMinded
        ? this.findBudgetStays(request).catch((): HotelOption[] => [])
        : ([] as HotelOption[]),
    ]);

    const names = new Set(hotels?.items.map((h) => h.name.toLowerCase()));
    const extra = budgetStays.filter((s) => !names.has(s.name.toLowerCase()));
    // Budget stays first when that's what was asked for.
    const items =
      request.stayType === 'budget'
        ? [...extra, ...(hotels?.items ?? [])]
        : [...(hotels?.items ?? []), ...extra];

    // Nothing at all and the hotel search failed: say it's unavailable, not
    // that the place has nowhere to stay.
    if (!items.length && hotelError) {
      throw hotelError instanceof Error
        ? hotelError
        : new Error('Hotel search failed');
    }
    if (!items.length && hotels) return hotels;

    return toSection(items, 'No places to stay were found for these dates.');
  }

  /** Hostels and guest houses (homestays, dharamshalas) from Places. */
  private async findBudgetStays(
    request: OptionsRequest,
  ): Promise<HotelOption[]> {
    const kinds = [
      {
        type: 'hostel',
        query: `hostels in ${request.destination}`,
        category: 'hostel' as const,
      },
      {
        type: 'guest_house',
        query: `homestays and guest houses in ${request.destination}`,
        category: 'guest_house' as const,
      },
    ];

    const results = await Promise.all(
      kinds.map((kind) =>
        this.places
          .search({
            query: kind.query,
            type: kind.type,
            maxResults: BUDGET_STAYS_PER_KIND,
          })
          .then((r) =>
            r.places.map((p) => ({ place: p, category: kind.category })),
          )
          .catch(() => []),
      ),
    );

    const seen = new Set<string>();
    return results.flat().flatMap(({ place, category }): HotelOption[] => {
      const key = place.name.toLowerCase();
      if (seen.has(key) || OFFICIAL_STAY.test(place.name)) return [];
      seen.add(key);

      return [
        {
          id: `stay-${place.id}`,
          name: place.name,
          category,
          rating: place.rating,
          reviewCount: place.userRatingCount,
          photoUrl: place.photoUrl,
          latitude: place.latitude,
          longitude: place.longitude,
          mapsUrl: mapsUrl(place.name, request.destination),
          source: place.source,
        },
      ];
    });
  }

  /** Fills in coordinates the provider didn't return, for the trip map. */
  private async locateMissing(
    venues: { name: string; latitude?: number; longitude?: number }[],
    destination: string,
  ): Promise<void> {
    if (!this.locator) return;

    const missing = venues
      .filter((v) => v.latitude === undefined || v.longitude === undefined)
      .slice(0, MAX_LOOKUPS);

    await withTimeout(
      Promise.all(
        missing.map(async (venue) => {
          const found = await this.locator!.locate(venue.name, destination);

          if (found) Object.assign(venue, found);
        }),
      ),
      LOOKUP_TIMEOUT_MS,
    ).catch(() => undefined);
  }

  /** The subset of options the planner builds the itinerary from. */
  /**
   * What the planner is told about the options. Hotel prices go in the
   * trip currency with stay totals; with a budget, each is marked as
   * fitting or not and the spending allowance is worked out.
   */
  toGrounding(
    options: TripOptions,
    trip?: {
      budget?: number | null;
      startDate: string;
      endDate: string;
      stayType?: 'hotel' | 'budget' | 'none';
      travelId?: string | null;
    },
  ): PlannerGrounding {
    // Travel is paid first, at the high estimate; the stay and the days are
    // planned inside what's left.
    const afterTravel =
      trip?.budget && trip.budget > 0
        ? budgetAfterTravel(trip.budget, options, trip.travelId)
        : null;
    const travel = chosenTravel(options.travel, trip?.travelId);
    const guide =
      afterTravel && trip
        ? guideBudget({
            budget: afterTravel.remaining,
            startDate: trip.startDate,
            endDate: trip.endDate,
            hotels: options.hotels.items,
          })
        : null;
    const nights = trip ? nightsBetween(trip.startDate, trip.endDate) : null;

    return {
      // Short ids ("r3", "p2") cost fewer tokens than provider ids; code maps
      // them back (plan-grounding.ts).
      restaurants: options.restaurants.items.map((r, i) => ({
        ref: restaurantRef(i),
        name: r.name,
        cuisines: r.cuisines,
        rating: r.rating,
        priceLevel: r.priceLevel,
      })),
      places: options.places.items.map((p, i) => ({
        ref: placeRef(i),
        name: p.name,
        types: p.types,
        rating: p.rating,
      })),
      hotels: options.hotels.items
        .map((h) => {
          const priced = guide?.hotels.find((p) => p.name === h.name);

          return {
            name: h.name,
            rating: h.rating,
            priceDisplay: h.priceDisplay,
            nightly: h.nightlyPrice,
            stay:
              h.nightlyPrice !== undefined && nights !== null
                ? h.nightlyPrice * nights
                : undefined,
            fits: priced?.fits,
            category: h.category,
            centreKm: h.centreKm,
          };
        })
        // Ones that fit first, so the model sees them first.
        .sort((a, b) => Number(b.fits ?? false) - Number(a.fits ?? false)),
      journey: options.journey && {
        from: options.journey.from,
        mode: options.journey.mode,
        straightKm: options.journey.straightKm,
        hours:
          travel?.hoursOneWay ??
          journeyHours(options.journey.mode, options.journey.straightKm),
      },
      travel: travel && {
        title: travel.title,
        mode: travel.mode,
        legs: travel.legs.map((l) => ({
          mode: l.mode,
          from: l.from,
          to: l.to,
          hours: l.hours,
          note: l.note,
        })),
        hoursOneWay: travel.hoursOneWay,
        fareHigh: travel.fareHigh,
        headline: options.travel?.headline,
      },
      stayType: trip?.stayType,
      budget: guide
        ? {
            total: trip?.budget ?? 0,
            travel: travel?.fareHigh ?? 0,
            remaining: afterTravel?.remaining ?? 0,
            nights: guide.nights,
            stayLimit: guide.stayLimit,
            dailySpend: guide.dailySpend,
            tight: guide.tight,
            cheapest: guide.cheapest && {
              name: guide.cheapest.name,
              stay: guide.cheapest.stay,
              centreKm: guide.cheapest.centreKm,
            },
          }
        : undefined,
      weather:
        options.weather?.status === 'ok' && options.weather.basis
          ? {
              basis: options.weather.basis,
              days: options.weather.items.map((d) => ({
                date: d.date,
                summary: describeWeatherCode(d.code),
                tempMax: d.tempMax,
                tempMin: d.tempMin,
                wet: isWetDay(d),
              })),
            }
          : undefined,
    };
  }

  private async section<T, S extends OptionSection<T> = OptionSection<T>>(
    label: string,
    run: () => Promise<S>,
    timeoutMs = SECTION_TIMEOUT_MS,
  ): Promise<S> {
    try {
      return await withTimeout(run(), timeoutMs);
    } catch (error) {
      this.logger.warn(
        `Options for ${label} failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return unavailable<T>(label) as S;
    }
  }

  private async findHotels(
    request: OptionsRequest,
  ): Promise<OptionSection<HotelOption>> {
    const result = await this.hotels.searchHotels({
      cityName: request.destination,
      checkInDate: request.startDate,
      checkOutDate: request.endDate,
      adults: request.travelers,
      currencyCode: request.currency,
      // All the provider has; the list is trimmed below by price as well as
      // popularity, so cheaper places aren't lost.
      maxResults: 30,
    });

    const hotels = priceSpread(result.hotels, HOTELS, CHEAPEST_HOTELS);
    // Listings share one currency; convert once so prices compare with the plan.
    const from = listedCurrency(
      hotels.find((h) => h.priceDisplay)?.priceDisplay,
    );
    const rate = await exchangeRate(from, request.currency);

    return toSection(
      hotels.map((hotel): HotelOption => {
        const listed = parseListedPrice(hotel.priceDisplay);

        return {
          id: hotel.hotelId,
          name: hotel.name,
          rating: hotel.rating ? Number(hotel.rating) || undefined : undefined,
          reviewCount: hotel.reviewCount,
          priceDisplay: hotel.priceDisplay,
          price: hotel.price && {
            currency: hotel.price.currency,
            total: hotel.price.total,
          },
          nightlyPrice:
            listed !== undefined && rate !== null
              ? Math.round(listed * rate)
              : undefined,
          priceConverted: listed !== undefined && rate !== null && rate !== 1,
          photoUrl: hotel.photoUrl,
          latitude: hotel.latitude,
          longitude: hotel.longitude,
          mapsUrl: mapsUrl(hotel.name, request.destination),
          source: result.provider,
        };
      }),
      'No hotels were found for these dates.',
    );
  }

  private async findRestaurants(
    request: OptionsRequest,
  ): Promise<OptionSection<RestaurantOption>> {
    const result = await this.restaurants.searchRestaurants({
      query: `restaurants in ${request.destination}`,
      maxResults: RESTAURANTS,
    });

    return toSection(
      result.restaurants.slice(0, RESTAURANTS).map((r): RestaurantOption => ({
        id: r.id,
        name: r.name,
        rating: r.rating,
        reviewCount: r.reviewCount,
        priceLevel: r.priceLevel,
        cuisines: r.cuisines,
        address: r.address,
        photoUrl: r.photoUrl,
        latitude: r.latitude,
        longitude: r.longitude,
        mapsUrl: mapsUrl(r.name, request.destination),
        source: r.source,
      })),
      'No restaurants were found.',
    );
  }

  private async findPlaces(
    request: OptionsRequest,
  ): Promise<OptionSection<PlaceOption>> {
    const result = await this.places.search({
      query: `things to do in ${request.destination}`,
      maxResults: PLACES,
    });

    // Searches for "things to do in Lisbon" can return Lisbon itself.
    const city = request.destination.split(',')[0].trim().toLowerCase();
    const places = result.places.filter(
      (p) => p.name.trim().toLowerCase() !== city,
    );

    return toSection(
      places.slice(0, PLACES).map((p): PlaceOption => ({
        id: p.id,
        name: p.name,
        rating: p.rating,
        reviewCount: p.userRatingCount,
        types: p.types,
        address: p.formattedAddress,
        photoUrl: p.photoUrl,
        latitude: p.latitude,
        longitude: p.longitude,
        mapsUrl: mapsUrl(p.name, request.destination),
        source: p.source,
      })),
      'No places were found.',
    );
  }

  private findWeather(request: OptionsRequest): Promise<WeatherOutlook> {
    return tripWeather(request.destination, request.startDate, request.endDate);
  }
}

/** Skyscanner India's search for the outbound flight, to compare live fares. */
export function flightSearchLink(
  origin: string,
  destination: string,
  date: string,
) {
  const yymmdd = date.slice(2).replace(/-/g, '');

  return {
    label: 'Compare live fares on Skyscanner',
    url: `https://www.skyscanner.co.in/transport/flights/${origin.toLowerCase()}/${destination.toLowerCase()}/${yymmdd}/`,
  };
}

/**
 * The flights section, from the schedules the travel step found (one search
 * per run: Aviationstack is tightly rate limited).
 */
export function flightsFrom(
  travel: GettingThere,
  request: OptionsRequest,
  mode: TravelMode,
): OptionSection<FlightOption> {
  if (travel.status === 'needs_origin') {
    return {
      status: 'needs_origin',
      items: [],
      note: 'Add where you are flying from to see flight options.',
    };
  }

  const flightOptions = travel.items.filter((o) => o.mode === 'flight');
  const pick =
    chosenTravel(travel)?.mode === 'flight'
      ? chosenTravel(travel)
      : flightOptions[0];
  const items = pick?.flights ?? flightOptions.flatMap((o) => o.flights ?? []);
  const sample = items[0];
  const links = sample
    ? [flightSearchLink(sample.origin, sample.destination, request.startDate)]
    : [];

  if (items.length) {
    const priced = items.some((f) => f.price !== undefined);
    return {
      status: 'ok',
      items,
      note: priced
        ? 'Live fares for your whole group, there and back, as airlines are selling them now. They can change until you book.'
        : 'Non-stop flights that fly this route. Fares are not included, so compare prices before you book.',
      links,
    };
  }

  if (travel.status === 'unavailable') {
    return {
      status: 'unavailable',
      items: [],
      note: "Live flight schedules aren't available right now.",
    };
  }

  // Travel couldn't be worked out at all (a place wasn't found): say why.
  if (!travel.items.length && travel.note) {
    return notSearched(travel.note);
  }

  if (mode !== 'flight' && mode !== 'unsure') {
    return notSearched(
      `You're going ${MODE_WORDS[mode]}, so flights weren't searched.`,
    );
  }

  return notSearched(
    flightOptions.length
      ? 'No non-stop schedules were found for this route. Connecting flights can still exist.'
      : "Flying isn't a practical way to make this trip.",
  );
}

const MODE_WORDS: Record<TravelMode, string> = {
  flight: 'by air',
  train: 'by train',
  bus: 'by bus',
  own_vehicle: 'by your own vehicle',
  unsure: '',
};

/**
 * The leanest realistic day per person, in the trip currency. Undefined
 * when there's no rate to convert with: then nothing is assumed.
 */
export async function costFloorFor(
  destination: string,
  currency: string,
): Promise<{ dailyPerPerson: number } | undefined> {
  const country = await destinationCountry(destination).catch(() => null);
  // Unknown is not "abroad": assume nothing rather than the wrong thing.
  if (!country) return undefined;
  const inr = country === 'IN' ? MIN_DAILY_INR.domestic : MIN_DAILY_INR.abroad;
  const rate = await exchangeRate('INR', currency).catch(() => null);

  return rate ? { dailyPerPerson: Math.round(inr * rate) } : undefined;
}

/** A section that was deliberately not searched, with the reason. */
function notSearched<T>(note: string): OptionSection<T> {
  return { status: 'empty', items: [], note };
}

/**
 * The first `size` results, but always including the `cheapest` lowest
 * listed prices: popularity alone favours expensive hotels.
 */
export function priceSpread<T extends { priceDisplay?: string }>(
  items: T[],
  size: number,
  cheapest: number,
): T[] {
  const price = (item: T) => parseListedPrice(item.priceDisplay);
  const cheap = items
    .filter((i) => price(i) !== undefined)
    .sort((a, b) => price(a)! - price(b)!)
    .slice(0, cheapest);
  const picked = new Set(cheap);

  for (const item of items) {
    if (picked.size >= size) break;
    picked.add(item);
  }

  // Keep the provider's order (its relevance) among what's kept.
  return items.filter((i) => picked.has(i));
}
