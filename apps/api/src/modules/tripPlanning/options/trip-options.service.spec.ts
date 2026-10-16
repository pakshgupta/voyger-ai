import { ServiceUnavailableException } from '@nestjs/common';
import { TripOptionsService } from './trip-options.service';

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
    resolve?: jest.Mock;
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
    resolve:
      overrides.resolve ??
      jest.fn((text: string) =>
        Promise.resolve(
          text === 'Delhi' ? 'DEL' : text === 'Kanazawa' ? 'KMQ' : null,
        ),
      ),
  };

  const locate = jest
    .fn()
    .mockResolvedValue({ latitude: 36.56, longitude: 136.65 });
  const service = new TripOptionsService(
    { searchHotels: mocks.hotels },
    { searchRestaurants: mocks.restaurants },
    { search: mocks.places },
    { search: mocks.flights },
    { resolveIataCode: mocks.resolve },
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
    expect(options.hotels.items[0].mapsUrl).toContain('google.com/maps');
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

  it('searches hotels by city name, and flights by resolved airports', async () => {
    const { service, mocks } = setup();

    await service.gather({ ...request, origin: 'Delhi' });

    expect(mocks.hotels).toHaveBeenCalledWith(
      expect.objectContaining({
        cityName: 'Kanazawa',
        adults: 2,
      }),
    );
    expect(mocks.flights).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: 'DEL',
        destination: 'KMQ',
        departureDate: '2026-11-20',
        returnDate: '2026-11-23',
        currencyCode: 'INR',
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
    expect(mocks.flights).not.toHaveBeenCalled();
  });

  it('isolates failures: one broken provider leaves the others intact', async () => {
    const { service } = setup({
      hotels: jest
        .fn()
        .mockRejectedValue(new ServiceUnavailableException('quota')),
      flights: jest.fn().mockRejectedValue(new Error('boom')),
    });

    const options = await service.gather({ ...request, origin: 'Delhi' });

    expect(options.hotels.status).toBe('unavailable');
    expect(options.hotels.note).toContain('hotels');
    expect(options.flights.status).toBe('unavailable');
    expect(options.restaurants.status).toBe('ok');
    expect(options.places.status).toBe('ok');
  });

  it('reports an empty result with a reason, and unmatched airports', async () => {
    const { service } = setup({
      restaurants: jest
        .fn()
        .mockResolvedValue({ provider: 'x', restaurants: [] }),
      resolve: jest.fn().mockResolvedValue(null),
    });

    const options = await service.gather({ ...request, origin: 'Nowhere' });

    expect(options.restaurants).toMatchObject({ status: 'empty' });
    expect(options.restaurants.note).toBeTruthy();
    expect(options.flights.status).toBe('empty');
    expect(options.flights.note).toContain('Nowhere');
  });

  it('still helps when flights cannot be fetched: a link, never invented fares', async () => {
    const { service } = setup({
      flights: jest
        .fn()
        .mockRejectedValue(new ServiceUnavailableException('down')),
    });

    const { flights } = await service.gather({ ...request, origin: 'Delhi' });

    expect(flights).toMatchObject({ status: 'unavailable', items: [] });
    expect(flights.links?.[0]?.url).toContain('google.com/travel/flights');
    expect(decodeURIComponent(flights.links![0].url)).toContain(
      'Flights from Delhi to Kanazawa on 2026-11-20 through 2026-11-23',
    );
  });

  it('adds the link when an airport cannot be matched too', async () => {
    const { service } = setup({ resolve: jest.fn().mockResolvedValue(null) });

    const { flights } = await service.gather({ ...request, origin: 'Delhi' });

    expect(flights.status).toBe('empty');
    expect(flights.links).toHaveLength(1);
  });

  it('turns options into the compact grounding the planner reads', async () => {
    const { service } = setup();
    const options = await service.gather({ ...request, origin: 'Delhi' });

    expect(service.toGrounding(options)).toEqual({
      restaurants: [
        {
          name: 'Sushi Z',
          cuisines: ['Sushi'],
          rating: 4.8,
          priceLevel: undefined,
        },
      ],
      places: [{ name: 'Kenrokuen', types: ['Gardens'], rating: 4.7 }],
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
      // Delhi to Kanazawa: far enough that flights are searched; no land
      // journey time is guessed for an undecided mode.
      journey: { from: 'Delhi', mode: 'unsure', straightKm: 5550, hours: null },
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

    it("doesn't look for flights when the traveler drives", async () => {
      const { service, mocks } = setup();

      const options = await service.gather({
        ...request,
        origin: 'Delhi',
        travelMode: 'own_vehicle',
      });

      expect(mocks.flights).not.toHaveBeenCalled();
      expect(options.flights.note).toBe(
        "You're going by your own vehicle, so flights weren't searched.",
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
