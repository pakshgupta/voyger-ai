import { ServiceUnavailableException } from '@nestjs/common';
import type { GettingThereAgent } from 'src/modules/ai/agents/gettingThere/gettingThere.agent';
import type { TravelOptionDraft } from 'src/modules/ai/agents/gettingThere/gettingThere.schema';
import { TripOptionsService } from './trip-options.service';
import { clearGettingThereCache } from './getting-there';

beforeEach(() => clearGettingThereCache());

// Network-backed helpers are replaced so the tests stay offline.
jest.mock('./fx', () => ({
  listedCurrency: () => 'USD',
  exchangeRate: jest.fn().mockResolvedValue(90),
}));
jest.mock('./trip-weather', () => ({
  ...jest.requireActual<object>('./trip-weather'),
  placePosition: jest.fn((name: string) =>
    Promise.resolve(
      name.startsWith('Delhi')
        ? { latitude: 28.61, longitude: 77.21 }
        : name.startsWith('Kanazawa')
          ? { latitude: 36.56, longitude: 136.65 }
          : null,
    ),
  ),
  destinationCountry: jest.fn().mockResolvedValue(null),
  tripWeather: jest.fn().mockResolvedValue({
    status: 'ok',
    items: [{ date: '2026-11-20', tempMax: 12, tempMin: 5, code: 3 }],
    basis: 'forecast',
  }),
}));

/** A flight option as the travel agent drafts it. */
const travelDraft = (
  mode: TravelOptionDraft['mode'],
  title: string,
  hubCode: string,
  fareLow: number,
  fareHigh: number,
): TravelOptionDraft => ({
  mode,
  title,
  legs: [
    {
      mode: 'flight',
      from: 'Delhi (DEL)',
      to: hubCode,
      hubCode,
      hours: 9,
      note: null,
      railClass: null,
      fareLow: 0,
      fareHigh: 0,
    },
    {
      mode: 'bus',
      from: hubCode,
      to: 'Kanazawa',
      hubCode: null,
      hours: 1,
      note: null,
      railClass: null,
      fareLow: 0,
      fareHigh: 0,
    },
  ],
  hoursOneWay: 12,
  fareLow,
  fareHigh,
  why: 'Fastest',
  caveats: [],
});

const request = {
  destination: 'Kanazawa',
  startDate: '2026-11-20',
  endDate: '2026-11-23',
  travelers: 2,
  currency: 'INR',
};

function setup(
  overrides: {
    hotels?: jest.Mock;
    restaurants?: jest.Mock;
    places?: jest.Mock;
    flights?: jest.Mock;
    locate?: jest.Mock | null;
    travel?: jest.Mock;
  } = {},
) {
  const mocks = {
    hotels:
      overrides.hotels ??
      jest.fn().mockResolvedValue({
        provider: 'tripadvisor',
        hotels: [
          {
            hotelId: 'h1',
            name: 'Hotel A',
            rating: '4.5',
            reviewCount: 120,
            priceDisplay: '$100',
            checkInDate: '2026-11-20',
            checkOutDate: '2026-11-23',
          },
        ],
      }),
    restaurants:
      overrides.restaurants ??
      jest.fn().mockResolvedValue({
        provider: 'google',
        restaurants: [
          {
            id: 'r1',
            name: 'Sushi Z',
            rating: 4.8,
            cuisines: ['Sushi'],
            source: 'google',
          },
        ],
      }),
    places:
      overrides.places ??
      jest.fn().mockResolvedValue({
        provider: 'google',
        places: [
          {
            id: 'p1',
            name: 'Kenrokuen',
            rating: 4.7,
            types: ['Gardens'],
            formattedAddress: 'Kanazawa',
            userRatingCount: 900,
            source: 'google',
          },
        ],
      }),
    flights:
      overrides.flights ??
      jest.fn().mockResolvedValue({
        provider: 'amadeus',
        flights: [
          {
            id: 'f1',
            airline: 'AI',
            flightNumber: 'AI306',
            origin: 'DEL',
            destination: 'KMQ',
            price: 52000,
            currency: 'INR',
            stops: 1,
            source: 'amadeus',
            raw: { secret: true },
          },
        ],
      }),
    travel:
      overrides.travel ??
      jest.fn().mockResolvedValue({
        headline:
          'Kanazawa has no airport of its own; fly into Komatsu (KMQ), 30 km away.',
        destinationHasAirport: false,
        destinationHasStation: true,
        options: [
          travelDraft(
            'flight',
            'Fly to Komatsu, then bus',
            'KMQ',
            90000,
            120000,
          ),
          travelDraft(
            'flight',
            'Fly to Toyama, then train',
            'TOY',
            95000,
            125000,
          ),
        ],
        recommendedIndex: 0,
      }),
  };

  const locate = jest
    .fn()
    .mockResolvedValue({ latitude: 36.56, longitude: 136.65 });
  const service = new TripOptionsService(
    { searchHotels: mocks.hotels },
    { searchRestaurants: mocks.restaurants },
    { search: mocks.places },
    { search: mocks.flights },
    { plan: mocks.travel } as unknown as GettingThereAgent,
    overrides.locate === null
      ? undefined
      : { locate: overrides.locate ?? locate },
  );

  return { service, mocks };
}

describe('TripOptionsService', () => {
  it('gathers all four sections in the app shape, without provider internals', async () => {
    const { service } = setup();

    const options = await service.gather({ ...request, origin: 'Delhi' });

    expect(options.hotels).toMatchObject({
      status: 'ok',
      items: [
        {
          id: 'h1',
          name: 'Hotel A',
          rating: 4.5,
          priceDisplay: '$100',
          source: 'tripadvisor',
        },
      ],
    });
    expect(options.restaurants.items[0]).toMatchObject({
      name: 'Sushi Z',
      cuisines: ['Sushi'],
    });
    expect(options.places.items[0]).toMatchObject({
      name: 'Kenrokuen',
      reviewCount: 900,
      address: 'Kanazawa',
    });
    expect(options.flights.items[0]).toMatchObject({
      airline: 'AI',
      origin: 'DEL',
      stops: 1,
    });
    expect(options.travel).toMatchObject({
      status: 'ok',
      chosenId: 'travel-1',
    });
    expect(options.travel?.headline).toContain('Komatsu');
    expect(JSON.stringify(options)).not.toContain('secret');
  });

  it('converts listed hotel prices into the trip currency, and adds weather', async () => {
    const { service } = setup();

    const options = await service.gather(request);

    expect(options.hotels.items[0]).toMatchObject({
      priceDisplay: '$100',
      nightlyPrice: 9000,
      priceConverted: true,
    });
    expect(options.hotels.items[0].mapsUrl).toContain('openstreetmap.org');
    expect(options.weather).toMatchObject({ status: 'ok', basis: 'forecast' });
  });

  it('locates venues the provider returned without coordinates, for the map', async () => {
    const locate = jest
      .fn()
      .mockResolvedValue({ latitude: 36.56, longitude: 136.65 });
    const { service } = setup({ locate });

    const options = await service.gather(request);

    expect(options.hotels.items[0]).toMatchObject({
      latitude: 36.56,
      longitude: 136.65,
    });
    expect(locate).toHaveBeenCalledWith(
      options.hotels.items[0].name,
      'Kanazawa',
    );
  });

  it('searches hotels by city name, and flights between the nearest real airports', async () => {
    const { service, mocks } = setup();

    await service.gather({ ...request, origin: 'Delhi' });

    expect(mocks.hotels).toHaveBeenCalledWith(
      expect.objectContaining({
        cityName: 'Kanazawa',
        adults: 2,
      }),
    );
    // Kanazawa has no airport: Komatsu (KMQ) is the nearest one.
    expect(mocks.flights).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: 'DEL',
        destination: 'KMQ',
        departureDate: '2026-11-20',
      }),
    );
    expect(mocks.travel).toHaveBeenCalledWith(
      'system',
      expect.objectContaining({
        destinationAirports: expect.arrayContaining([
          expect.objectContaining({ code: 'KMQ' }),
        ]) as unknown,
      }),
    );
  });

  it('asks for an origin instead of guessing one', async () => {
    const { service, mocks } = setup();

    const options = await service.gather(request);

    expect(options.flights).toMatchObject({
      status: 'needs_origin',
      items: [],
    });
    expect(options.travel?.status).toBe('needs_origin');
    expect(mocks.flights).not.toHaveBeenCalled();
    expect(mocks.travel).not.toHaveBeenCalled();
  });

  it('isolates failures: one broken provider leaves the others intact', async () => {
    const { service } = setup({
      hotels: jest
        .fn()
        .mockRejectedValue(new ServiceUnavailableException('quota')),
      travel: jest.fn().mockRejectedValue(new Error('boom')),
    });

    const options = await service.gather({ ...request, origin: 'Delhi' });

    expect(options.hotels.status).toBe('unavailable');
    expect(options.hotels.note).toContain('hotels');
    expect(options.travel?.status).toBe('unavailable');
    expect(options.flights.status).toBe('unavailable');
    expect(options.restaurants.status).toBe('ok');
    expect(options.places.status).toBe('ok');
  });

  it('still offers ways there when flight schedules cannot be fetched', async () => {
    const { service } = setup({
      flights: jest
        .fn()
        .mockRejectedValue(new ServiceUnavailableException('down')),
    });

    const options = await service.gather({ ...request, origin: 'Delhi' });

    expect(options.travel?.items).toHaveLength(2);
    expect(options.travel?.items[0].flights).toBeUndefined();
    expect(options.flights.status).toBe('empty');
  });

  it('reports an empty result with a reason, and places it cannot find', async () => {
    const { service } = setup({
      restaurants: jest
        .fn()
        .mockResolvedValue({ provider: 'x', restaurants: [] }),
    });

    const options = await service.gather({ ...request, origin: 'Nowhere' });

    expect(options.restaurants).toMatchObject({ status: 'empty' });
    expect(options.restaurants.note).toBeTruthy();
    expect(options.travel?.note).toContain('Nowhere');
    expect(options.flights.status).toBe('empty');
    expect(options.flights.note).toContain('Nowhere');
  });

  it('drops ways there through airports that are not near the destination', async () => {
    const { service } = setup({
      travel: jest.fn().mockResolvedValue({
        headline: '',
        destinationHasAirport: true,
        destinationHasStation: true,
        options: [
          // Kanazawa has no airport code "KNZ": invented, so dropped.
          travelDraft('flight', 'Fly to Kanazawa', 'KNZ', 50000, 60000),
          travelDraft('flight', 'Fly to Komatsu', 'KMQ', 90000, 120000),
        ],
        recommendedIndex: 0,
      }),
    });

    const { travel } = await service.gather({ ...request, origin: 'Delhi' });

    expect(travel?.items.map((o) => o.title)).toEqual(['Fly to Komatsu']);
    expect(travel?.items[0].recommended).toBe(true);
  });

  it('links to compare live fares for the flights it found', async () => {
    const { service } = setup();

    const { flights } = await service.gather({ ...request, origin: 'Delhi' });

    expect(flights.links?.[0]?.url).toBe(
      'https://www.skyscanner.co.in/transport/flights/del/kmq/261120/',
    );
  });

  it('turns options into the compact grounding the planner reads', async () => {
    const { service } = setup();
    const options = await service.gather({ ...request, origin: 'Delhi' });

    expect(service.toGrounding(options)).toEqual({
      restaurants: [
        {
          // The short id the planner returns as venueId.
          ref: 'r1',
          name: 'Sushi Z',
          cuisines: ['Sushi'],
          rating: 4.8,
          priceLevel: undefined,
        },
      ],
      places: [
        { ref: 'p1', name: 'Kenrokuen', types: ['Gardens'], rating: 4.7 },
      ],
      // In the trip currency, with no budget nothing is marked.
      hotels: [
        {
          name: 'Hotel A',
          rating: 4.5,
          priceDisplay: '$100',
          nightly: 9000,
          stay: undefined,
          fits: undefined,
          category: undefined,
          // Measured from the destination's centre.
          centreKm: 1,
        },
      ],
      // The chosen way there sets the journey time.
      journey: { from: 'Delhi', mode: 'unsure', straightKm: 5550, hours: 12 },
      travel: {
        title: 'Fly to Komatsu, then bus',
        mode: 'flight',
        legs: [
          {
            mode: 'flight',
            from: 'Delhi (DEL)',
            to: 'KMQ',
            hours: 9,
            note: undefined,
          },
          {
            mode: 'bus',
            from: 'KMQ',
            to: 'Kanazawa',
            hours: 1,
            note: undefined,
          },
        ],
        hoursOneWay: 12,
        fareHigh: 120000,
        headline:
          'Kanazawa has no airport of its own; fly into Komatsu (KMQ), 30 km away.',
      },
      stayType: undefined,
      budget: undefined,
      weather: {
        basis: 'forecast',
        days: [
          {
            date: '2026-11-20',
            summary: 'cloudy',
            tempMax: 12,
            tempMin: 5,
            wet: false,
          },
        ],
      },
    });
  });

  describe('for every kind of traveler', () => {
    const hotelCards = [
      ['h1', 'Grand Palace', '$300'],
      ['h2', 'Hill View Resort', '$180'],
      ['h3', 'Mall Road Hotel', '$95'],
      ['h4', 'Pine Lodge', '$40'],
      ['h5', 'Cloud End', '$220'],
      ['h6', 'Budget Inn', '$25'],
    ].map(([hotelId, name, priceDisplay]) => ({
      hotelId,
      name,
      priceDisplay,
      checkInDate: '2026-11-20',
      checkOutDate: '2026-11-23',
    }));

    it("doesn't search stays when the traveler needs none", async () => {
      const { service, mocks } = setup();

      const options = await service.gather({ ...request, stayType: 'none' });

      expect(mocks.hotels).not.toHaveBeenCalled();
      expect(options.hotels).toMatchObject({
        status: 'empty',
        note: "You said you don't need a place to stay.",
      });
    });

    it('puts hostels and guest houses first for a budget stay', async () => {
      const places = jest.fn((req: { type?: string }) =>
        Promise.resolve({
          provider: 'google',
          places:
            req.type === 'hostel'
              ? [{ id: 'x1', name: 'Zostel', rating: 4.6, source: 'google' }]
              : req.type === 'guest_house'
                ? [{ id: 'x2', name: 'Kempty Homestay', source: 'google' }]
                : [{ id: 'p1', name: 'Kenrokuen', source: 'google' }],
        }),
      );
      const { service } = setup({ places });

      const options = await service.gather({ ...request, stayType: 'budget' });

      expect(
        options.hotels.items.map((h) => [h.name, h.category ?? 'hotel']),
      ).toEqual([
        ['Zostel', 'hostel'],
        ['Kempty Homestay', 'guest_house'],
        ['Hotel A', 'hotel'],
      ]);
    });

    it('always includes the cheapest hotels, not just the popular ones', async () => {
      const hotels = jest.fn().mockResolvedValue({
        provider: 'tripadvisor',
        hotels: [
          ...hotelCards,
          ...hotelCards.map((h) => ({
            ...h,
            hotelId: `${h.hotelId}b`,
            name: `${h.name} 2`,
          })),
        ],
      });
      const { service } = setup({ hotels });

      const options = await service.gather(request);
      const names = options.hotels.items.map((h) => h.name);

      expect(names).toHaveLength(10);
      // The two cheapest sit at the end of the provider's list.
      expect(names).toContain('Budget Inn 2');
      expect(names).toContain('Pine Lodge 2');
      expect(hotels).toHaveBeenCalledWith(
        expect.objectContaining({ maxResults: 30 }),
      );
    });

    it("keeps the traveler's own way when they drive, with others to compare", async () => {
      const { service, mocks } = setup({
        travel: jest.fn().mockResolvedValue({
          headline: '',
          destinationHasAirport: false,
          destinationHasStation: true,
          options: [
            travelDraft('flight', 'Fly to Komatsu', 'KMQ', 90000, 120000),
            {
              ...travelDraft('own_vehicle', 'Drive', 'KMQ', 150000, 200000),
              legs: [
                {
                  mode: 'own_vehicle',
                  from: 'Delhi',
                  to: 'Kanazawa',
                  hubCode: null,
                  hours: 90,
                  note: null,
                  railClass: null,
                  fareLow: 0,
                  fareHigh: 0,
                },
              ],
            },
          ],
          recommendedIndex: 0,
        }),
      });

      const options = await service.gather({
        ...request,
        origin: 'Delhi',
        travelMode: 'own_vehicle',
      });

      expect(mocks.travel).toHaveBeenCalledWith(
        'system',
        expect.objectContaining({ preferredMode: 'own_vehicle' }),
      );
      expect(options.travel?.items.find((o) => o.recommended)?.mode).toBe(
        'own_vehicle',
      );
      expect(options.journey).toEqual({
        from: 'Delhi',
        to: 'Kanazawa',
        mode: 'own_vehicle',
        straightKm: 5550,
      });
    });
  });
});
