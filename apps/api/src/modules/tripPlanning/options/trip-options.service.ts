import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import type { PlannerGrounding } from 'src/modules/ai/agents/planner/planner.prompt';
import type { AirportResolver } from 'src/modules/ai/providers/flights/airport-resolver.interface';
import type { FlightProvider } from 'src/modules/ai/providers/flights/flight-provider.interface';
import type { HotelProvider } from 'src/modules/ai/providers/hotels/hotel-provider.interface';
import type { PlacesProvider } from 'src/modules/ai/providers/places/places-provider.interface';
import {
  AIRPORT_RESOLVER,
  FLIGHT_PROVIDER,
  HOTEL_PROVIDER,
  PLACES_PROVIDER,
  RESTAURANT_PROVIDER,
} from 'src/modules/ai/providers/provider.tokens';
import type { RestaurantProvider } from 'src/modules/ai/providers/restaurants/restaurant-provider.interface';
import type {
  FlightOption,
  HotelOption,
  OptionSection,
  OptionsRequest,
  PlaceOption,
  RestaurantOption,
  TripOptions,
  WeatherOutlook,
} from './trip-options.types';
import { exchangeRate, listedCurrency } from './fx';
import { describeWeatherCode, isWetDay, tripWeather } from './trip-weather';
import { VENUE_LOCATOR, type VenueLocator } from './venue-locator';
import { guideBudget, nightsBetween } from './budget';
import { localCurrencyFor } from './local-currency';

/** Per section: a slow provider must not hold up the whole plan. */
export const SECTION_TIMEOUT_MS = 25_000;

const HOTELS = 8;
const RESTAURANTS = 12;
const PLACES = 12;
const FLIGHTS = 6;
/** Coordinates looked up per run (each is a paid Google call). */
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

/** A Google Maps search for a named place in the destination. */
export const mapsUrl = (name: string, destination: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${destination}`)}`;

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
    @Inject(AIRPORT_RESOLVER) private readonly airports: AirportResolver,
    @Optional()
    @Inject(VENUE_LOCATOR)
    private readonly locator?: VenueLocator,
  ) {}

  async gather(request: OptionsRequest): Promise<TripOptions> {
    const [hotels, restaurants, places, flights, weather, local] =
      await Promise.all([
        this.section('hotels', () => this.findHotels(request)),
        this.section('restaurants', () => this.findRestaurants(request)),
        this.section('things to do', () => this.findPlaces(request)),
        this.section('flights', () => this.findFlights(request)),
        this.section('weather', () => this.findWeather(request)),
        localCurrencyFor(request.destination, request.currency),
      ]);

    await this.locateMissing(
      [...hotels.items, ...restaurants.items, ...places.items],
      request.destination,
    );

    return {
      hotels,
      restaurants,
      places,
      flights,
      weather,
      ...(local && { local }),
    };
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
    trip?: { budget?: number | null; startDate: string; endDate: string },
  ): PlannerGrounding {
    const guide =
      trip?.budget && trip.budget > 0
        ? guideBudget({
            budget: trip.budget,
            startDate: trip.startDate,
            endDate: trip.endDate,
            hotels: options.hotels.items,
          })
        : null;
    const nights = trip ? nightsBetween(trip.startDate, trip.endDate) : null;

    return {
      restaurants: options.restaurants.items.map((r) => ({
        name: r.name,
        cuisines: r.cuisines,
        rating: r.rating,
        priceLevel: r.priceLevel,
      })),
      places: options.places.items.map((p) => ({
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
          };
        })
        // Ones that fit first, so the model sees them first.
        .sort((a, b) => Number(b.fits ?? false) - Number(a.fits ?? false)),
      budget: guide
        ? {
            nights: guide.nights,
            stayLimit: guide.stayLimit,
            dailySpend: guide.dailySpend,
            tight: guide.tight,
            cheapest: guide.cheapest && {
              name: guide.cheapest.name,
              stay: guide.cheapest.stay,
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

  private async section<T>(
    label: string,
    run: () => Promise<OptionSection<T>>,
  ): Promise<OptionSection<T>> {
    try {
      return await withTimeout(run(), SECTION_TIMEOUT_MS);
    } catch (error) {
      this.logger.warn(
        `Options for ${label} failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return unavailable<T>(label);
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
      maxResults: HOTELS,
    });

    const hotels = result.hotels.slice(0, HOTELS);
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

  private async findFlights(
    request: OptionsRequest,
  ): Promise<OptionSection<FlightOption>> {
    if (!request.origin) {
      return {
        status: 'needs_origin',
        items: [],
        note: 'Add where you are flying from to see flight options.',
      };
    }

    const links = [flightSearchLink(request)];

    const [origin, destination] = await Promise.all([
      this.airports.resolveIataCode(request.origin),
      this.airports.resolveIataCode(request.destination),
    ]);

    if (!origin || !destination) {
      const missing = !origin ? request.origin : request.destination;

      return {
        status: 'empty',
        items: [],
        note: `We couldn't match an airport for ${missing}. Search by city to compare nearby airports.`,
        links,
      };
    }

    try {
      const result = await this.flights.search({
        origin,
        destination,
        departureDate: request.startDate,
        returnDate: request.endDate,
        adults: request.travelers,
        currencyCode: request.currency,
        maxResults: FLIGHTS,
      });

      const section = toSection(
        result.flights.slice(0, FLIGHTS).map((f): FlightOption => ({
          id: f.id,
          airline: f.airline,
          flightNumber: f.flightNumber,
          origin: f.origin,
          destination: f.destination,
          departureAt: f.departureAt,
          arrivalAt: f.arrivalAt,
          duration: f.duration,
          stops: f.stops,
          price: f.price,
          currency: f.currency,
          source: f.source,
        })),
        `No non-stop scheduled flights were found from ${origin} to ${destination} on ${request.startDate}. Connecting flights can still exist, so compare them on a flight search.`,
      );

      return section.status === 'ok'
        ? {
            ...section,
            note: 'Non-stop schedules for your departure day. Fares are not included, so compare prices on a flight search.',
            links,
          }
        : { ...section, links };
    } catch (error) {
      this.logger.warn(
        `Flight search failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return {
        status: 'unavailable',
        items: [],
        note: `Live fares for ${origin} to ${destination} aren't available right now. Compare them on a flight search.`,
        links,
      };
    }
  }
}

/** A pre-filled search on Google Flights, which also handles nearby airports. */
export function flightSearchLink(request: OptionsRequest) {
  const query = `Flights from ${request.origin} to ${request.destination} on ${request.startDate} through ${request.endDate}`;

  return {
    label: 'Compare fares on Google Flights',
    url: `https://www.google.com/travel/flights?q=${encodeURIComponent(query)}`,
  };
}
