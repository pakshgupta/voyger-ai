import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import { buildPlannerPrompt } from 'src/modules/ai/agents/planner/planner.prompt';
import { budgetIssues } from '../graph/plan-validation';
import {
  budgetWarning,
  guideBudget,
  nightsBetween,
  stayCostFor,
} from './budget';
import type { HotelOption } from './trip-options.types';

const hotel = (
  name: string,
  nightlyPrice?: number,
  rating = 4,
): HotelOption => ({
  id: name,
  name,
  rating,
  nightlyPrice,
  mapsUrl: '',
  source: 'test',
});

// Mussoorie, 4 days (3 nights), 20,000 INR for everything.
const trip = { budget: 20000, startDate: '2026-11-10', endDate: '2026-11-13' };
const hotels = [
  hotel('JW Marriott', 20000, 4.8),
  hotel('Hotel Padmini', 3000, 4.1),
  hotel('Mall Road Inn', 2500, 3.9),
  hotel('No Price Lodge'),
];

function plan(stay: string, costs: number[]): PlannerPlanInput {
  return {
    tripTitle: 'Hills',
    destination: 'Mussoorie',
    summary: '',
    stay: { name: stay, reason: '', estimatedNightly: null },
    itinerary: [
      {
        day: 1,
        title: 'Day 1',
        summary: '',
        activities: costs.map((c, i) => ({
          time: `${String(9 + i).padStart(2, '0')}:00`,
          title: `Place ${i}`,
          description: '',
          estimatedCost: c,
        })),
      },
    ],
    travelTips: [],
    packingHighlights: [],
    estimatedBudget: null,
  };
}

describe('guideBudget', () => {
  it('works out nights, a stay limit and what is left per day', () => {
    const guide = guideBudget({ ...trip, hotels });

    expect(nightsBetween(trip.startDate, trip.endDate)).toBe(3);
    expect(guide.stayLimit).toBe(10000);
    expect(guide.hotels.map((h) => [h.name, h.stay, h.fits])).toEqual([
      ['Mall Road Inn', 7500, true],
      ['Hotel Padmini', 9000, true],
      ['JW Marriott', 60000, false],
    ]);
    // 20,000 less the dearest fitting stay (9,000), over 4 days.
    expect(guide.dailySpend).toBe(2750);
    expect(guide.tight).toBe(false);
  });

  it('says so when even the cheapest stay is too much', () => {
    const guide = guideBudget({
      ...trip,
      budget: 5000,
      hotels: [hotel('Hotel Padmini', 3000)],
    });

    expect(guide.tight).toBe(true);
    expect(guide.cheapest?.stay).toBe(9000);
  });

  it('finds the stay a plan recommends by name', () => {
    const guide = guideBudget({ ...trip, hotels });

    expect(stayCostFor('Hotel Padmini', guide)).toBe(9000);
    expect(stayCostFor('The JW Marriott Mussoorie', guide)).toBe(60000);
    expect(stayCostFor('Somewhere else', guide)).toBeUndefined();
  });
});

describe('budgetIssues', () => {
  const guide = guideBudget({ ...trip, hotels });
  const request = { budget: 20000, currency: 'INR' };

  it('counts the hotel: a 20,000-a-night stay is far over a 20,000 trip', () => {
    const issues = budgetIssues(
      plan('JW Marriott', [500, 800]),
      request,
      guide,
    );

    expect(issues[0]).toContain(
      'The stay at JW Marriott costs about 60,000 INR',
    );
    expect(issues[0]).toContain('Mall Road Inn (7,500 INR)');
  });

  it('accepts a plan that fits, stay included', () => {
    expect(
      budgetIssues(plan('Hotel Padmini', [1500, 2000, 3000]), request, guide),
    ).toEqual([]);
  });

  it('asks for cheaper activities when the stay fits but the rest does not', () => {
    const issues = budgetIssues(
      plan('Hotel Padmini', [8000, 7000]),
      request,
      guide,
    );

    // Padmini fits, so it isn't swapped; 22,000 (with tolerance) - 9,000.
    expect(issues).toEqual([
      expect.stringContaining('keep them under about 13,000 INR'),
    ]);
  });

  it("doesn't ask the impossible when no stay fits", () => {
    const tight = guideBudget({
      ...trip,
      budget: 5000,
      hotels: [hotel('Hotel Padmini', 3000)],
    });

    expect(
      budgetIssues(plan('Hotel Padmini', [100]), { budget: 5000 }, tight),
    ).toEqual([]);
  });
});

describe('planner prompt with a budget', () => {
  it('gives the model converted prices and the worked-out allowance', () => {
    const guide = guideBudget({ ...trip, hotels });
    const prompt = buildPlannerPrompt({
      request: {
        destination: 'Mussoorie',
        startDate: trip.startDate,
        endDate: trip.endDate,
        currency: 'INR',
        travelers: 2,
        interests: [],
        budget: 20000,
      },
      grounding: {
        restaurants: [],
        places: [],
        hotels: [
          { name: 'Mall Road Inn', nightly: 2500, stay: 7500, fits: true },
          { name: 'JW Marriott', nightly: 20000, stay: 60000, fits: false },
        ],
        budget: {
          nights: guide.nights,
          stayLimit: guide.stayLimit,
          dailySpend: guide.dailySpend,
          tight: guide.tight,
        },
      },
    });

    expect(prompt).toContain('INCLUDING the hotel');
    expect(prompt).toContain(
      '- Mall Road Inn, 2500 INR per night = 7500 INR for the stay [FITS BUDGET]',
    );
    expect(prompt).toContain('[OVER BUDGET]');
    expect(prompt).toContain('at most about 10000 INR');
    expect(prompt).toContain('about 2750 INR per day');
  });
});

describe('budgetWarning', () => {
  // Hyderabad, 16-29 Dec (13 nights), 2 travelers, 20,000 INR.
  const trip = {
    budget: 20000,
    startDate: '2026-12-16',
    endDate: '2026-12-29',
  };
  const stay = (
    id: string,
    nightlyPrice: number | undefined,
    category?: HotelOption['category'],
  ): HotelOption => ({
    id,
    name: id,
    nightlyPrice,
    category,
    mapsUrl: '',
    source: 't',
  });
  const options = [
    stay('Hotel ORIGIN', 1806, 'hotel'),
    stay('Zostel', undefined, 'hostel'),
    stay('Charminar Homestay', undefined, 'guest_house'),
  ];

  it('stops a hotel trip the cheapest hotel already outprices', () => {
    expect(
      budgetWarning({ ...trip, stayType: 'hotel' }, options)?.cheapest.name,
    ).toBe('Hotel ORIGIN');
  });

  it("doesn't judge a budget stay by hotel prices (no loop back to the warning)", () => {
    expect(budgetWarning({ ...trip, stayType: 'budget' }, options)).toBeNull();
  });

  it('judges a budget stay by listed budget stays', () => {
    expect(
      budgetWarning({ ...trip, stayType: 'budget' }, [
        ...options,
        stay('Pricey Hostel', 1500, 'hostel'),
      ])?.cheapest.name,
    ).toBe('Pricey Hostel');
  });
});
