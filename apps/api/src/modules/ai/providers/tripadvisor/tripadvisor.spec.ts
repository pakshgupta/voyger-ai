import {
  BadRequestException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { firstSuccessful } from '../provider-chain';
import { TripadvisorClient } from './tripadvisor.client';
import {
  cleanTitle,
  isSponsored,
  mapAttraction,
  mapHotel,
  mapRestaurant,
  parseCuisines,
  parsePriceLevel,
  parseReviewCount,
  pickGeo,
  placeNameFrom,
} from './tripadvisor.mappers';
import {
  TripadvisorAirportResolver,
  TripadvisorHotelProvider,
  TripadvisorPlacesProvider,
  TripadvisorRestaurantProvider,
  pickAirport,
} from './tripadvisor.providers';

// Shapes copied from real tripadvisor-com1 responses (trimmed to what we read).
const AUTOCOMPLETE = [
  {
    geoId: 3874225,
    trackingItems: {
      dataType: 'LOCATION',
      placeType: 'DISTRICT',
      text: 'Lisbon District',
    },
  },
  {
    geoId: 12659702,
    trackingItems: {
      dataType: 'LOCATION',
      placeType: 'ACCOMMODATION',
      text: 'Corpo Santo Hotel',
    },
  },
  {
    geoId: 189158,
    trackingItems: { dataType: 'LOCATION', placeType: 'CITY', text: 'Lisbon' },
  },
  { trackingItems: { dataType: 'RESCUE' } },
];

const hotelCard = {
  cardTitle: { string: '1. Hotel Da Baixa' },
  bubbleRating: { rating: 4.9, numberReviews: { string: '(3,460)' } },
  cardLink: { route: { typedParams: { contentId: '13402042' } } },
  commerceInfo: { priceForDisplay: { string: '$271' } },
};

const restaurantCard = {
  cardTitle: { string: 'Alma Asiatica' },
  primaryInfo: { text: '$$ - $$$ • Asian • Thai' },
  bubbleRating: { rating: 5, numberReviews: { string: '(12)' } },
  cardLink: { route: { typedParams: { contentId: '26835353' } } },
};

const sponsoredCard = {
  ...restaurantCard,
  cardTitle: { string: 'Paid Place' },
  cardLink: { route: { typedParams: { contentId: '1' } } },
  labels: [{ text: { string: 'Sponsored' } }],
};

const attractionCard = {
  cardTitle: { string: '1. Alfama' },
  primaryInfo: { text: 'Neighborhoods' },
  secondaryInfo: { text: 'Alfama' },
  bubbleRating: { rating: 4.5, numberReviews: { string: '(21,493)' } },
  cardLink: { route: { typedParams: { contentId: 195649 } } },
};

describe('mappers', () => {
  it('picks a city before a district and never a hotel', () => {
    expect(pickGeo(AUTOCOMPLETE)).toEqual({ geoId: 189158, name: 'Lisbon' });
    expect(pickGeo([AUTOCOMPLETE[1]])).toBeNull();
    expect(pickGeo(undefined)).toBeNull();
    // Edinburgh comes back as a municipality, after hotels named after it.
    expect(
      pickGeo([
        {
          geoId: 188782,
          trackingItems: {
            dataType: 'LOCATION',
            placeType: 'ACCOMMODATION',
            text: 'The Caledonian Edinburgh',
          },
        },
        {
          geoId: 186525,
          trackingItems: {
            dataType: 'LOCATION',
            placeType: 'MUNICIPALITY',
            text: 'Edinburgh',
          },
        },
      ]),
    ).toEqual({ geoId: 186525, name: 'Edinburgh' });
  });

  it('parses the display strings Tripadvisor sends', () => {
    expect(cleanTitle('12. Hotel Da Baixa')).toBe('Hotel Da Baixa');
    expect(cleanTitle('Plain Name')).toBe('Plain Name');
    expect(parseReviewCount('(3,460)')).toBe(3460);
    expect(parseReviewCount(undefined)).toBeUndefined();
    expect(parsePriceLevel('$$ - $$$ • Asian')).toBe(2);
    expect(parsePriceLevel('Asian • Thai')).toBeUndefined();
    expect(parseCuisines('$$ - $$$ • Asian • Thai')).toEqual(['Asian', 'Thai']);
    expect(placeNameFrom('restaurants in Lisbon')).toBe('Lisbon');
    expect(placeNameFrom('sushi near Kyoto')).toBe('Kyoto');
    expect(placeNameFrom('Lisbon')).toBe('Lisbon');
  });

  it('maps a hotel, keeping the displayed price as text, not a quote', () => {
    const hotel = mapHotel(hotelCard, {
      checkInDate: '2026-11-20',
      checkOutDate: '2026-11-23',
    });

    expect(hotel).toEqual({
      hotelId: '13402042',
      name: 'Hotel Da Baixa',
      rating: '4.9',
      reviewCount: 3460,
      priceDisplay: '$271',
      checkInDate: '2026-11-20',
      checkOutDate: '2026-11-23',
    });
    expect(hotel).not.toHaveProperty('price');
  });

  it('maps restaurants and attractions, and skips cards without an id or name', () => {
    expect(mapRestaurant(restaurantCard)).toEqual({
      id: '26835353',
      name: 'Alma Asiatica',
      rating: 5,
      reviewCount: 12,
      priceLevel: 2,
      cuisines: ['Asian', 'Thai'],
      source: 'tripadvisor',
    });
    expect(mapAttraction(attractionCard)).toMatchObject({
      id: '195649',
      name: 'Alfama',
      userRatingCount: 21493,
      types: ['Neighborhoods', 'Alfama'],
    });
    expect(mapRestaurant({ cardTitle: { string: 'No id' } })).toBeNull();
    expect(mapAttraction({})).toBeNull();
  });

  it('detects sponsored placements', () => {
    expect(isSponsored(sponsoredCard)).toBe(true);
    expect(isSponsored(restaurantCard)).toBe(false);
  });
});

function makeClient(config: Record<string, string | undefined> = {}) {
  const values = { RAPID_API_TRAVEL_API_KEY: 'secret-key-123', ...config };
  const configService = {
    get: (key: string) => values[key as keyof typeof values],
  } as unknown as ConfigService;

  return new TripadvisorClient(configService);
}

function mockFetch(
  responses: Array<{ status?: number; body?: unknown } | Error>,
) {
  const queue = [...responses];

  return jest.spyOn(global, 'fetch').mockImplementation(() => {
    const next = queue.shift();

    if (!next) return Promise.reject(new Error('fetch script exhausted'));
    if (next instanceof Error) return Promise.reject(next);

    return Promise.resolve({
      ok: (next.status ?? 200) < 400,
      status: next.status ?? 200,
      json: () => Promise.resolve(next.body ?? {}),
    } as Response);
  });
}

afterEach(() => jest.restoreAllMocks());

describe('TripadvisorClient', () => {
  it('sends the key and host as headers only, never in the URL', async () => {
    const fetchSpy = mockFetch([{ body: { data: [] } }]);

    await makeClient().get('/auto-complete', { query: 'Lisbon' });

    const [url, init] = fetchSpy.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(
      'https://tripadvisor-com1.p.rapidapi.com/auto-complete?query=Lisbon',
    );
    expect(url.toString()).not.toContain('secret-key-123');
    expect(init.headers).toMatchObject({
      'x-rapidapi-key': 'secret-key-123',
      'x-rapidapi-host': 'tripadvisor-com1.p.rapidapi.com',
    });
  });

  it('fails clearly, without the key, when not configured or rejected', async () => {
    await expect(
      makeClient({ RAPID_API_TRAVEL_API_KEY: undefined }).get('/x', {}),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    mockFetch([{ status: 403, body: { message: 'You are not subscribed' } }]);
    const error = await makeClient()
      .get('/x', {})
      .catch((e: Error) => e);
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as Error).message).toBe('Tripadvisor returned HTTP 403');
    expect((error as Error).message).not.toContain('secret-key-123');
  });

  it('turns a network failure or timeout into a service error', async () => {
    mockFetch([new Error('socket hang up')]);

    await expect(makeClient().get('/x', {})).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('treats status:false (HTTP 200) as a bad request with the API detail', async () => {
    mockFetch([
      { body: { status: false, errors: { endDate: 'endDate is required' } } },
    ]);

    await expect(makeClient().get('/x', {})).rejects.toThrow(
      'Tripadvisor rejected the request: endDate is required',
    );
  });

  it('resolves a place once and caches it', async () => {
    const fetchSpy = mockFetch([{ body: { data: AUTOCOMPLETE } }]);
    const client = makeClient();

    const a = await client.resolveGeo('Lisbon');
    const b = await client.resolveGeo('  lisbon ');

    expect(a).toEqual({ geoId: 189158, name: 'Lisbon' });
    expect(b).toEqual(a);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('reports an unknown place instead of guessing', async () => {
    mockFetch([{ body: { data: [AUTOCOMPLETE[1]] } }]);

    await expect(
      makeClient().resolveGeo('Nowhereville'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('Tripadvisor providers', () => {
  const geo = { geoId: 189158, name: 'Lisbon' };
  const clientWith = (payload: unknown) =>
    ({
      resolveGeo: jest.fn().mockResolvedValue(geo),
      get: jest.fn().mockResolvedValue(payload),
    }) as unknown as TripadvisorClient & {
      resolveGeo: jest.Mock;
      get: jest.Mock;
    };

  it('hotels: validates input, searches the resolved geo, and limits results', async () => {
    const client = clientWith({
      data: { hotels: Array.from({ length: 5 }, () => hotelCard) },
    });
    const provider = new TripadvisorHotelProvider(client);

    const result = await provider.searchHotels({
      cityCode: 'Lisbon',
      checkInDate: '2026-11-20',
      checkOutDate: '2026-11-23',
      maxResults: 3,
    });

    expect(result.provider).toBe('tripadvisor');
    expect(result.hotels).toHaveLength(3);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(client.get).toHaveBeenCalledWith('/hotels/search', {
      geoId: 189158,
      checkIn: '2026-11-20',
      checkOut: '2026-11-23',
    });

    await expect(
      provider.searchHotels({
        checkInDate: '2026-11-20',
        checkOutDate: '2026-11-23',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      provider.searchHotels({
        cityCode: 'Lisbon',
        checkInDate: '2026-11-23',
        checkOutDate: '2026-11-20',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('restaurants: drops sponsored, applies filters, needs a place name', async () => {
    const cheap = {
      ...restaurantCard,
      cardTitle: { string: 'Cheap Eats' },
      primaryInfo: { text: '$ • Portuguese' },
      bubbleRating: { rating: 3.5, numberReviews: { string: '(9)' } },
      cardLink: { route: { typedParams: { contentId: '2' } } },
    };
    const client = clientWith({
      data: { restaurants: [sponsoredCard, restaurantCard, cheap] },
    });
    const provider = new TripadvisorRestaurantProvider(client);

    const all = await provider.searchRestaurants({
      query: 'restaurants in Lisbon',
    });
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(client.resolveGeo).toHaveBeenCalledWith('Lisbon');
    expect(all.restaurants.map((r) => r.name)).toEqual([
      'Alma Asiatica',
      'Cheap Eats',
    ]);

    const filtered = await provider.searchRestaurants({
      query: 'Lisbon',
      minRating: 4,
      cuisine: ['thai'],
      priceLevels: [2],
    });
    expect(filtered.restaurants.map((r) => r.name)).toEqual(['Alma Asiatica']);

    await expect(
      provider.searchRestaurants({ latitude: 1, longitude: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('places: sends the dates the endpoint requires and returns attractions', async () => {
    const client = clientWith({ data: { attractions: [attractionCard] } });
    const provider = new TripadvisorPlacesProvider(client);

    const result = await provider.search({ query: 'things to do in Lisbon' });

    expect(result.places).toHaveLength(1);
    const params = (client.get.mock.calls[0] as unknown[])[1] as {
      startDate: string;
      endDate: string;
    };
    expect(params.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(params.endDate > params.startDate).toBe(true);
  });
});

describe('firstSuccessful', () => {
  const logger = new Logger('test');
  const make = (fn: () => Promise<string>) => ({ run: fn });

  beforeEach(() =>
    jest.spyOn(logger, 'warn').mockImplementation(() => undefined),
  );

  it('returns the first success without calling later providers', async () => {
    const later = jest.fn().mockResolvedValue('later');

    const result = await firstSuccessful(
      [make(() => Promise.resolve('first')), make(later)],
      (p) => p.run(),
      logger,
    );

    expect(result).toBe('first');
    expect(later).not.toHaveBeenCalled();
  });

  it('falls through failures and logs them without secrets', async () => {
    const result = await firstSuccessful(
      [
        make(() => Promise.reject(new Error('quota'))),
        make(() => Promise.resolve('second')),
      ],
      (p) => p.run(),
      logger,
    );

    expect(result).toBe('second');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it('throws the last error when every provider fails', async () => {
    await expect(
      firstSuccessful(
        [
          make(() => Promise.reject(new Error('one'))),
          make(() => Promise.reject(new Error('two'))),
        ],
        (p) => p.run(),
        logger,
      ),
    ).rejects.toThrow('two');
  });
});

describe('TripadvisorAirportResolver', () => {
  const clientReturning = (data: unknown) =>
    ({
      get: jest.fn().mockResolvedValue({ data }),
    }) as unknown as TripadvisorClient & {
      get: jest.Mock;
    };

  it('uses an explicit code without any lookup', async () => {
    const client = clientReturning([]);
    const resolver = new TripadvisorAirportResolver(client);

    expect(await resolver.resolveIataCode('DEL')).toBe('DEL');
    expect(
      await resolver.resolveIataCode('Delhi (del)'.replace('del', 'DEL')),
    ).toBe('DEL');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(client.get).not.toHaveBeenCalled();
  });

  it('looks a city up once and caches the answer', async () => {
    const client = clientReturning([
      { type: 'AIRPORT', airportCode: 'DEL' },
      { type: 'AIRPORT', airportCode: 'HDO' },
    ]);
    const resolver = new TripadvisorAirportResolver(client);

    expect(await resolver.resolveIataCode('Delhi')).toBe('DEL');
    expect(await resolver.resolveIataCode(' delhi ')).toBe('DEL');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(client.get).toHaveBeenCalledTimes(1);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(client.get).toHaveBeenCalledWith('/flights/auto-complete', {
      query: 'Delhi',
    });
  });

  it('returns null for a city with no airport, and never throws', async () => {
    expect(
      await new TripadvisorAirportResolver(clientReturning([])).resolveIataCode(
        'Kanazawa',
      ),
    ).toBeNull();

    const failing = {
      get: jest.fn().mockRejectedValue(new Error('quota')),
    } as unknown as TripadvisorClient;
    expect(
      await new TripadvisorAirportResolver(failing).resolveIataCode('Paris'),
    ).toBeNull();
  });
});

describe('pickAirport', () => {
  const london = [
    {
      airportCode: 'ELS',
      name: 'East London, South Africa - East London (ELS)',
    },
    {
      airportCode: 'YXU',
      name: 'London, Canada - Metropolitan Area Airport (YXU)',
    },
    { airportCode: 'LON', name: 'London, United Kingdom - All Airports (LON)' },
  ];

  it('prefers the city itself, and its all-airports code', () => {
    expect(pickAirport(london, 'London')).toBe('LON');
  });

  it('falls back to the first airport, or null', () => {
    expect(
      pickAirport([{ airportCode: 'KMQ', name: 'Komatsu (KMQ)' }], 'Kanazawa'),
    ).toBe('KMQ');
    expect(pickAirport([], 'Nowhere')).toBeNull();
  });
});
