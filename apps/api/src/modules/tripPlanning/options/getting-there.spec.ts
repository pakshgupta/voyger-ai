import type {
  GettingThereResponse,
  TravelOptionDraft,
} from 'src/modules/ai/agents/gettingThere/gettingThere.schema';
import { checkTravelOptions } from './getting-there';
import { railFareRange } from './rail-fares';
import { OFFICIAL_STAY } from './trip-options.service';

// Mumbai to Mussoorie: Dehradun is the gateway for both air and rail.
const context = {
  originAirports: [
    {
      code: 'BOM',
      name: 'Mumbai',
      city: 'Mumbai',
      country: 'IN',
      km: 2,
      size: 'large' as const,
    },
  ],
  destinationAirports: [
    {
      code: 'DED',
      name: 'Dehradun Jolly Grant',
      city: 'Dehradun',
      country: 'IN',
      km: 30,
      size: 'medium' as const,
    },
  ],
  destinationStations: [
    { code: 'DDN', name: 'Dehradun', km: 16 },
    { code: 'HW', name: 'Haridwar', km: 57 },
  ],
  preferredMode: 'unsure',
  flights: [
    {
      id: 'f1',
      flightNumber: 'AI2741',
      origin: 'BOM',
      destination: 'DED',
      departureAt: '2026-12-12T07:40',
      source: 'aviationstack',
    },
  ],
};

const option = (
  mode: TravelOptionDraft['mode'],
  legs: TravelOptionDraft['legs'],
  fareLow: number,
  fareHigh: number,
): TravelOptionDraft => ({
  mode,
  title: `${mode} option`,
  legs,
  hoursOneWay: 10,
  fareLow,
  fareHigh,
  why: '',
  caveats: [],
});

const leg = (
  mode: TravelOptionDraft['legs'][number]['mode'],
  to: string,
  hubCode: string | null,
) => ({
  mode,
  from: 'Mumbai',
  to,
  hubCode,
  hours: 2,
  note: null,
  railClass: null,
  fareLow: 0,
  fareHigh: 0,
});

const draft = (
  options: TravelOptionDraft[],
  recommendedIndex = 0,
): GettingThereResponse => ({
  headline: '',
  destinationHasAirport: false,
  destinationHasStation: false,
  options,
  recommendedIndex,
});

describe('checkTravelOptions', () => {
  it('drops a flight into a town without an airport', () => {
    const items = checkTravelOptions(
      draft([
        option('flight', [leg('flight', 'Mussoorie', 'MUS')], 20000, 30000),
        option(
          'flight',
          [leg('flight', 'Dehradun', 'ded'), leg('cab', 'Mussoorie', 'null')],
          24000,
          36000,
        ),
      ]),
      context,
    );

    expect(items).toHaveLength(1);
    expect(items[0].legs.map((l) => l.hubCode)).toEqual(['DED', undefined]);
    // Real schedules into that airport ride along.
    expect(items[0].flights?.map((f) => f.flightNumber)).toEqual(['AI2741']);
  });

  it('keeps a train only to a real station near the destination', () => {
    const items = checkTravelOptions(
      draft([
        option('train', [leg('train', 'Mussoorie', 'MSR')], 5000, 8000),
        option('train', [leg('train', 'Haridwar Junction', null)], 6000, 9000),
        option('train', [leg('train', 'Dehradun', 'DDN')], 7000, 10000),
      ]),
      context,
    );

    expect(items.map((o) => o.title)).toEqual(['train option', 'train option']);
    expect(items.map((o) => o.fareHigh)).toEqual([9000, 10000]);
  });

  it('orders by the high fare and fixes swapped estimates', () => {
    const items = checkTravelOptions(
      draft([
        option('flight', [leg('flight', 'Dehradun', 'DED')], 36000, 24000),
        option('bus', [leg('bus', 'Dehradun', null)], 3000, 4000),
      ]),
      context,
    );

    expect(items.map((o) => [o.mode, o.fareLow, o.fareHigh])).toEqual([
      ['bus', 3000, 4000],
      ['flight', 24000, 36000],
    ]);
  });

  it('picks the way the traveler asked for when it is on the list', () => {
    const options = [
      option('bus', [leg('bus', 'Dehradun', null)], 3000, 4000),
      option('flight', [leg('flight', 'Dehradun', 'DED')], 24000, 36000),
    ];

    const asked = checkTravelOptions(draft(options, 0), {
      ...context,
      preferredMode: 'flight',
    });
    const undecided = checkTravelOptions(draft(options, 0), context);

    expect(asked.find((o) => o.recommended)?.mode).toBe('flight');
    expect(undecided.find((o) => o.recommended)?.mode).toBe('bus');
  });

  it('prices Indian trains from the Railways fare table, not the AI', () => {
    const train = {
      ...leg('train', 'Dehradun', 'DDN'),
      railClass: '3A' as const,
      // The model's guess for the train, which is replaced.
      fareLow: 20000,
      fareHigh: 30000,
    };
    const cab = {
      ...leg('cab', 'Mussoorie', null),
      fareLow: 2000,
      fareHigh: 3000,
    };

    const [priced] = checkTravelOptions(
      draft([option('train', [train, cab], 0, 0)]),
      { ...context, rail: { straightKm: 1380, travelers: 2, inrRate: 1 } },
    );
    const [rail, road] = priced.legs;
    const perPerson = railFareRange('3A', 1380);

    expect(rail).toMatchObject({
      fareBasis: 'railways',
      railClass: '3A',
      // Two travelers, both ways: four tickets.
      fareLow: perPerson.low * 4,
      fareHigh: perPerson.high * 4,
    });
    expect(road).toMatchObject({ fareBasis: 'estimate', fareLow: 2000 });
    expect(priced.fareLow).toBe(perPerson.low * 4 + 2000);
    expect(priced.fareHigh).toBe(perPerson.high * 4 + 3000);
  });

  it('uses live fares for flights, and shows the priced offers', () => {
    const flight = {
      ...leg('flight', 'Dehradun', 'DED'),
      // The model's guess, which live fares replace.
      fareLow: 10000,
      fareHigh: 12000,
    };
    const offers = [
      {
        total: 24200,
        currency: 'INR',
        airline: 'IndiGo',
        outbound: {
          flightNumbers: ['6E5156'],
          origin: 'BOM',
          destination: 'DED',
          departAt: '2026-12-12T15:40',
          stops: 0,
        },
      },
    ];

    const [priced] = checkTravelOptions(
      draft([option('flight', [flight], 0, 0)]),
      { ...context, fares: { DED: { low: 24200, high: 31000, offers } } },
    );

    expect(priced.legs[0]).toMatchObject({
      fareBasis: 'live',
      fareLow: 24200,
      fareHigh: 31000,
    });
    expect(priced.flights?.[0]).toMatchObject({
      flightNumber: '6E5156',
      price: 24200,
      source: 'duffel',
    });
  });

  it('drops options with no fare at all', () => {
    expect(
      checkTravelOptions(
        draft([option('bus', [leg('bus', 'Dehradun', null)], 0, 0)]),
        context,
      ),
    ).toEqual([]);
  });
});

describe('gatherGettingThere', () => {
  it('gives the same answer for the same trip, without asking twice', async () => {
    jest.resetModules();
    jest.doMock('./trip-weather', () => ({
      placePosition: (name: string) =>
        Promise.resolve(
          name === 'Mumbai'
            ? { latitude: 19.08, longitude: 72.88 }
            : { latitude: 30.46, longitude: 78.06 },
        ),
    }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('./getting-there') as typeof import('./getting-there');
    const plan = jest
      .fn()
      .mockResolvedValue(
        draft([option('bus', [leg('bus', 'Dehradun', null)], 3000, 4000)]),
      );
    const deps = {
      agent: { plan },
      flights: {
        search: jest.fn().mockResolvedValue({ flights: [], provider: 't' }),
      },
    };
    const request = {
      origin: 'Mumbai',
      destination: 'Mussoorie',
      startDate: '2026-12-12',
      endDate: '2026-12-15',
      travelers: 2,
      currency: 'INR',
    };

    const first = await mod.gatherGettingThere(deps, request);
    const second = await mod.gatherGettingThere(deps, {
      ...request,
      origin: ' mumbai ',
    });

    expect(second).toBe(first);
    expect(plan).toHaveBeenCalledTimes(1);
    jest.dontMock('./trip-weather');
  });
});

describe('OFFICIAL_STAY', () => {
  it('drops guest houses the public cannot book, and keeps the rest', () => {
    expect(
      [
        'Central Government Touring Officers Guest House',
        'Survey of India Guest House',
        'PWD Inspection Bungalow',
        'Rose paying guest house',
        'Zostel Mussoorie',
        'Hotel Deep',
      ].filter((n) => !OFFICIAL_STAY.test(n)),
    ).toEqual(['Rose paying guest house', 'Zostel Mussoorie', 'Hotel Deep']);
  });
});
