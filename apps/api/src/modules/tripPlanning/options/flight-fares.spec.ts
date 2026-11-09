import { fareRange, searchFares, toFareOffers } from './flight-fares';

/** A Duffel offer, trimmed to the fields Voyager reads (shape per API v2). */
const offer = (total: string, numbers: string[][], owner = 'IndiGo') => ({
  total_amount: total,
  total_currency: 'INR',
  owner: { name: owner },
  slices: numbers.map((flights, s) => ({
    segments: flights.map((number, i) => ({
      departing_at: `2026-12-${12 + s * 3}T0${7 + i}:40:00`,
      arriving_at: `2026-12-${12 + s * 3}T0${8 + i}:55:00`,
      origin: { iata_code: s === 0 ? (i === 0 ? 'BOM' : 'DEL') : 'DED' },
      destination: {
        iata_code: s === 0 ? (i === flights.length - 1 ? 'DED' : 'DEL') : 'BOM',
      },
      marketing_carrier: { name: owner, iata_code: number.slice(0, 2) },
      marketing_carrier_flight_number: number.slice(2),
    })),
  })),
});

describe('toFareOffers', () => {
  it('reads Duffel offers into fares, cheapest first', () => {
    const fares = toFareOffers([
      offer('31480.00', [['AI2741'], ['AI2742']], 'Air India'),
      offer('24200.50', [['6E5156'], ['6E5157']]),
      { total_amount: 'oops', total_currency: 'INR', slices: [] },
    ]);

    expect(fares.map((f) => f.total)).toEqual([24200.5, 31480]);
    expect(fares[0]).toMatchObject({
      currency: 'INR',
      airline: 'IndiGo',
      outbound: {
        flightNumbers: ['6E5156'],
        origin: 'BOM',
        destination: 'DED',
        departAt: '2026-12-12T07:40',
        stops: 0,
      },
      inbound: { origin: 'DED', destination: 'BOM' },
    });
  });

  it('counts connections', () => {
    const [fare] = toFareOffers([offer('20000', [['AI101', 'AI812']])]);

    expect(fare.outbound).toMatchObject({
      flightNumbers: ['AI101', 'AI812'],
      origin: 'BOM',
      destination: 'DED',
      stops: 1,
    });
  });
});

describe('fareRange', () => {
  it('plans on the cheapest few, not just the very cheapest seat', () => {
    const fares = toFareOffers(
      ['20000', '21000', '22500', '26000', '40000'].map((t) =>
        offer(t, [['6E1']]),
      ),
    );

    expect(fareRange(fares)).toEqual({ low: 20000, high: 26000 });
    expect(fareRange([])).toBeNull();
  });
});

describe('searchFares', () => {
  const original = process.env.DUFFEL_ACCESS_TOKEN;
  afterEach(() => {
    process.env.DUFFEL_ACCESS_TOKEN = original;
    jest.restoreAllMocks();
  });

  it('is off without a token', async () => {
    delete process.env.DUFFEL_ACCESS_TOKEN;
    const fetchSpy = jest.spyOn(global, 'fetch');

    await expect(
      searchFares({
        origin: 'BOM',
        destination: 'DED',
        departDate: '2026-12-12',
        adults: 2,
      }),
    ).resolves.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('asks for a return trip for every traveler, in economy', async () => {
    process.env.DUFFEL_ACCESS_TOKEN = 'duffel_test_abcdefghijklmnopqrstuvwxyz';
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { offers: [offer('24000', [['6E1'], ['6E2']])] },
        }),
        { status: 200 },
      ),
    );

    const fares = await searchFares({
      origin: 'BOM',
      destination: 'DED',
      departDate: '2026-12-12',
      returnDate: '2026-12-15',
      adults: 2,
    });

    const [url, init] = fetchSpy.mock.calls[0] as [URL, RequestInit];
    const body = JSON.parse(init.body as string) as {
      data: { slices: unknown[]; passengers: unknown[]; cabin_class: string };
    };
    expect(String(url)).toContain('return_offers=true');
    expect((init.headers as Record<string, string>)['Duffel-Version']).toBe(
      'v2',
    );
    expect(body.data.slices).toEqual([
      { origin: 'BOM', destination: 'DED', departure_date: '2026-12-12' },
      { origin: 'DED', destination: 'BOM', departure_date: '2026-12-15' },
    ]);
    expect(body.data.passengers).toEqual([
      { type: 'adult' },
      { type: 'adult' },
    ]);
    expect(body.data.cabin_class).toBe('economy');
    expect(fares?.[0].total).toBe(24000);
  });

  it('gives up quietly when Duffel says no', async () => {
    process.env.DUFFEL_ACCESS_TOKEN = 'duffel_test_abcdefghijklmnopqrstuvwxyz';
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('{"errors":[]}', { status: 422 }));

    await expect(
      searchFares({
        origin: 'BOM',
        destination: 'DED',
        departDate: '2026-12-12',
        adults: 1,
      }),
    ).resolves.toBeNull();
  });
});
