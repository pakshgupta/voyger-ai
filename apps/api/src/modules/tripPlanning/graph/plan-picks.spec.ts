import type { TripOptions } from '../options/trip-options.types';
import { hasPicks, picksToFeedback } from './plan-picks';

const options = {
  hotels: {
    status: 'ok',
    items: [{ id: 'h1', name: 'Hotel Da Baixa', mapsUrl: '', source: 't' }],
  },
  restaurants: {
    status: 'ok',
    items: [
      { id: 'r1', name: 'Cervejaria Ramiro', mapsUrl: '', source: 'g' },
      { id: 'r2', name: 'Taberna', mapsUrl: '', source: 'g' },
    ],
  },
  places: {
    status: 'ok',
    items: [{ id: 'p1', name: 'Belem Tower', mapsUrl: '', source: 'g' }],
  },
  flights: { status: 'needs_origin', items: [] },
  weather: { status: 'empty', items: [] },
} as TripOptions;

describe('picksToFeedback', () => {
  it('names the picked venues for the planner', () => {
    const feedback = picksToFeedback(
      { hotelId: 'h1', restaurantIds: ['r1'], placeIds: ['p1'] },
      options,
    );

    expect(feedback).toHaveLength(3);
    expect(feedback[0]).toContain('"Hotel Da Baixa"');
    expect(feedback[1]).toContain('"Cervejaria Ramiro"');
    expect(feedback[1]).not.toContain('Taberna');
    expect(feedback[2]).toContain('"Belem Tower"');
  });

  it('ignores ids the run never offered', () => {
    expect(
      picksToFeedback(
        { hotelId: 'evil', restaurantIds: ['nope'], placeIds: [] },
        options,
      ),
    ).toEqual([]);
  });

  it('knows when nothing was picked', () => {
    expect(hasPicks({ hotelId: null, restaurantIds: [], placeIds: [] })).toBe(
      false,
    );
    expect(hasPicks(undefined)).toBe(false);
    expect(hasPicks({ restaurantIds: ['r1'], placeIds: [] })).toBe(true);
  });
});
