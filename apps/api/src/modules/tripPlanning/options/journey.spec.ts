import { buildPlannerPrompt } from 'src/modules/ai/agents/planner/planner.prompt';
import { haversineKm, journeyHours, roundKm, wantsFlights } from './journey';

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

describe('long journeys, long stays and far hotels', () => {
  const request = {
    destination: 'Hyderabad',
    startDate: '2026-12-15',
    endDate: '2026-12-26',
    currency: 'INR',
    travelers: 2,
    interests: [],
    origin: 'Dehradun',
  };
  const grounding = (
    straightKm: number,
    hotels: { name: string; centreKm?: number }[] = [],
  ) => ({
    restaurants: [],
    places: [],
    hotels,
    journey: {
      from: 'Dehradun',
      mode: 'train' as const,
      straightKm,
      hours: journeyHours('train', straightKm),
    },
  });

  it('guesses land journey hours, never for flights or unknown distances', () => {
    // Dehradun to Hyderabad: 1440 km straight, well over a day by train.
    expect(journeyHours('train', 1440)).toBe(37);
    expect(journeyHours('bus', 200)).toBe(7);
    expect(journeyHours('flight', 1440)).toBeNull();
    expect(journeyHours('unsure', 1440)).toBeNull();
    expect(journeyHours('train', null)).toBeNull();
  });

  it('starts with arrival after a journey of more than a day', () => {
    const prompt = buildPlannerPrompt({ request, grounding: grounding(1440) });

    expect(prompt).toContain('about 37 hours each way, more than a day');
    expect(prompt).toContain('leave the day before the trip starts');
    expect(prompt).toContain('Day 12 is a departure day');
  });

  it('keeps day 1 for travel on a long journey', () => {
    const prompt = buildPlannerPrompt({ request, grounding: grounding(400) });

    expect(prompt).toContain('about 10 hours each way. Day 1 is mostly travel');
    expect(prompt).not.toContain('more than a day');
  });

  it('adds day trips to a long stay in one place, not to a short one', () => {
    expect(
      buildPlannerPrompt({ request, grounding: grounding(100) }),
    ).toContain('Include two or three full-day trips');
    expect(
      buildPlannerPrompt({
        request: { ...request, endDate: '2026-12-17' },
        grounding: grounding(100),
      }),
    ).not.toContain('## Day trips');
  });

  it('flags stays far from the centre', () => {
    const prompt = buildPlannerPrompt({
      request,
      grounding: grounding(100, [
        { name: 'Hotel Airport', centreKm: 25 },
        { name: 'Hotel Central', centreKm: 2 },
      ]),
    });

    expect(prompt).toMatch(/Hotel Airport.*, 25 km from the centre \[FAR\]/);
    expect(prompt).toMatch(/Hotel Central.*, 2 km from the centre$/m);
    expect(prompt).toContain('A stay marked [FAR] is well outside the centre');
  });
});
