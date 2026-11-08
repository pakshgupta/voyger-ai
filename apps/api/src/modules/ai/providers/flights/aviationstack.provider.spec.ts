import { ConfigService } from '@nestjs/config';
import axios from 'axios';

import { AviationstackProvider } from './aviationstack.provider';

jest.mock('axios', () => {
  const actual = jest.requireActual<{ default: object; isAxiosError: unknown }>(
    'axios',
  );
  const get = jest.fn();

  return {
    ...actual,
    __esModule: true,
    default: {
      ...actual.default,
      create: jest.fn(() => ({ get })),
    },
    __get: get,
  };
});

const get = (axios as unknown as { create: () => { get: jest.Mock } }).create()
  .get;

const row = (
  from: string,
  to: string,
  number: string,
  dep: string,
  arr: string,
) => ({
  departure: { iataCode: from, scheduledTime: dep },
  arrival: { iataCode: to, scheduledTime: arr },
  airline: { name: 'air india', iataCode: 'ai' },
  flight: { iataNumber: number },
});

describe('AviationstackProvider', () => {
  const provider = new AviationstackProvider({
    getOrThrow: () => 'test-key',
  } as unknown as ConfigService);

  const request = {
    origin: 'del',
    destination: 'bom',
    departureDate: '2026-11-20',
    maxResults: 5,
  };

  beforeEach(() => get.mockReset());

  it('keeps only flights from the origin, sorted, with overnight arrivals on the next day', async () => {
    get.mockResolvedValue({
      data: {
        data: [
          row(
            'DEL',
            'BOM',
            'ai660',
            '2026-11-20 22:30:00',
            '2026-11-21 00:40:00',
          ),
          row(
            'LHR',
            'BOM',
            'ba138',
            '2026-11-20 09:00:00',
            '2026-11-20 22:00:00',
          ),
          row(
            'DEL',
            'BOM',
            'ai101',
            '2026-11-20 06:00:00',
            '2026-11-20 08:10:00',
          ),
        ],
        pagination: { total: 3 },
      },
    });

    const { flights } = await provider.search(request);

    expect(get).toHaveBeenCalledWith(
      '/flightsFuture',
      expect.objectContaining({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        params: expect.objectContaining<Record<string, string>>({
          iataCode: 'BOM',
          type: 'arrival',
          date: '2026-11-20',
        }),
      }),
    );
    expect(flights.map((f) => f.flightNumber)).toEqual(['AI101', 'AI660']);
    expect(flights[0]).toMatchObject({
      origin: 'DEL',
      destination: 'BOM',
      departureAt: '2026-11-20T06:00',
      stops: 0,
      source: 'aviationstack',
    });
    expect(flights[1].arrivalAt).toBe('2026-11-21T00:40');
    expect(flights[0].airline).toBe('Air India');
    expect(flights[0].price).toBeUndefined();
  });

  it('uses the route recent flights as the schedule for the date, in one call', async () => {
    const recent = (
      number: string,
      date: string,
      dep: string,
      arr: string,
    ) => ({
      flight_date: date,
      departure: { iata: 'BOM', scheduled: `${date}T${dep}:00+00:00` },
      arrival: { iata: 'DED', scheduled: `${date}T${arr}:00+00:00` },
      airline: { name: 'IndiGo' },
      flight: { iata: number },
    });
    get.mockResolvedValueOnce({
      data: {
        data: [
          recent('6E5156', '2026-11-07', '15:40', '17:55'),
          recent('AI2741', '2026-11-07', '07:40', '09:55'),
          // The same flight on another day is one schedule entry.
          recent('6E5156', '2026-11-06', '15:40', '17:55'),
          {
            ...recent('AI9999', '2026-11-07', '10:00', '12:00'),
            flight: { iata: 'AI9999', codeshared: {} },
          },
        ],
      },
    });

    const { flights } = await provider.search({
      origin: 'BOM',
      destination: 'DED',
      departureDate: '2026-11-25',
    });

    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(
      '/flights',
      expect.objectContaining({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        params: expect.objectContaining({ dep_iata: 'BOM', arr_iata: 'DED' }),
      }),
    );
    expect(
      flights.map((f) => [f.flightNumber, f.departureAt, f.arrivalAt]),
    ).toEqual([
      ['AI2741', '2026-11-25T07:40', '2026-11-25T09:55'],
      ['6E5156', '2026-11-25T15:40', '2026-11-25T17:55'],
    ]);
  });

  it('returns no flights when nothing matches the route', async () => {
    get.mockResolvedValue({
      data: {
        data: [
          row(
            'LHR',
            'BOM',
            'ba138',
            '2026-11-20 09:00:00',
            '2026-11-20 22:00:00',
          ),
        ],
      },
    });

    await expect(provider.search(request)).resolves.toMatchObject({
      flights: [],
    });
  });

  it('expands a metro code, so LON matches Heathrow and Gatwick', async () => {
    get.mockResolvedValue({
      data: {
        data: [
          row(
            'LHR',
            'LIS',
            'tp1351',
            '2026-11-20 07:00:00',
            '2026-11-20 09:45:00',
          ),
          row(
            'LGW',
            'LIS',
            'u27651',
            '2026-11-20 06:10:00',
            '2026-11-20 08:55:00',
          ),
          row(
            'MAN',
            'LIS',
            'tp1321',
            '2026-11-20 06:00:00',
            '2026-11-20 09:00:00',
          ),
        ],
      },
    });

    const { flights } = await provider.search({
      ...request,
      origin: 'LON',
      destination: 'LIS',
    });

    expect(flights.map((f) => f.origin)).toEqual(['LGW', 'LHR']);
  });

  it('drops codeshare duplicates of the same flight', async () => {
    get.mockResolvedValue({
      data: {
        data: [
          {
            ...row(
              'DEL',
              'BOM',
              'a32110',
              '2026-11-20 05:00:00',
              '2026-11-20 07:15:00',
            ),
            codeshared: { flight: { iataNumber: '6e449' } },
          },
          row(
            'DEL',
            'BOM',
            '6e449',
            '2026-11-20 05:00:00',
            '2026-11-20 07:15:00',
          ),
        ],
      },
    });

    const { flights } = await provider.search(request);

    expect(flights.map((f) => f.flightNumber)).toEqual(['6E449']);
  });

  it('fails with a message that never contains the key', async () => {
    get.mockRejectedValue(
      Object.assign(new Error('Request failed with test-key'), {
        isAxiosError: true,
        response: {
          status: 429,
          data: { error: { code: 'rate_limit_reached' } },
        },
      }),
    );

    await expect(provider.search(request)).rejects.toThrow(
      'Aviationstack request failed (rate_limit_reached).',
    );
  });
});
