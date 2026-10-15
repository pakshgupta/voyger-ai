import { buildPlannerPrompt } from 'src/modules/ai/agents/planner/planner.prompt';
import { haversineKm, roundKm, wantsFlights } from './journey';

describe('journey', () => {
  it('measures distance between places', () => {
    // Dehradun to Mussoorie: about 16 km as the crow flies.
    const km = haversineKm(
      { latitude: 30.3165, longitude: 78.0322 },
      { latitude: 30.4598, longitude: 78.0644 },
    );
    expect(km).toBeGreaterThan(15);
    expect(km).toBeLessThan(17);
    expect(roundKm(km)).toBe(16);
  });

  it('only looks for flights when they make sense', () => {
    expect(wantsFlights('flight', 20)).toBe(true);
    expect(wantsFlights('own_vehicle', 2000)).toBe(false);
    expect(wantsFlights('train', 1500)).toBe(false);
    expect(wantsFlights('unsure', 35)).toBe(false);
    expect(wantsFlights('unsure', 900)).toBe(true);
    // Unknown distance: better to show them.
    expect(wantsFlights('unsure', null)).toBe(true);
  });
});

describe('planner prompt for road trips and no-stay trips', () => {
  const request = {
    destination: 'Mussoorie',
    startDate: '2026-11-10',
    endDate: '2026-11-12',
    currency: 'INR',
    travelers: 2,
    interests: [],
    budget: 5000,
    origin: 'Dehradun',
  };

  it('plans day trips by car from nearby, with no stay and fuel in the budget', () => {
    const prompt = buildPlannerPrompt({
      request,
      grounding: {
        restaurants: [],
        places: [],
        hotels: [],
        journey: { from: 'Dehradun', mode: 'own_vehicle', straightKm: 15 },
        stayType: 'none',
      },
    });

    expect(prompt).toContain(
      'drive their own car or bike (Dehradun is about 15 km away in a straight line; the road is longer, especially in hills, so estimate the real road distance)',
    );
    expect(prompt).toContain('estimated fuel and tolls');
    expect(prompt).toContain('Set "stay" to null');
    expect(prompt).toContain(
      'day trip that starts from and ends back at Dehradun',
    );
    expect(prompt).toContain('street food');
    expect(prompt).not.toContain('Places the traveler may stay at');
  });

  it('asks for an estimate for a budget stay without a listed price', () => {
    const prompt = buildPlannerPrompt({
      request,
      grounding: {
        restaurants: [],
        places: [],
        hotels: [{ name: 'Zostel', category: 'hostel', rating: 4.6 }],
        stayType: 'budget',
      },
    });

    expect(prompt).toContain('BUDGET stay');
    expect(prompt).toContain(
      '- Zostel (hostel), rated 4.6, price not listed (estimate it if you recommend it)',
    );
  });
});
