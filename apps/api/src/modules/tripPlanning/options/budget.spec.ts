import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import { buildPlannerPrompt } from 'src/modules/ai/agents/planner/planner.prompt';
import { budgetIssues } from '../graph/plan-validation';
import {
  checkFeasibility,
  guideBudget,
  nightsBetween,
  stayCostFor,
} from './budget';
import type { HotelOption, TravelOption } from './trip-options.types';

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
          venueId: null,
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

    expect(issues[0]).toContain('41,300 INR over the budget');
    expect(issues[1]).toContain(
      'The stay at JW Marriott costs about 60,000 INR',
    );
    expect(issues[1]).toContain('Mall Road Inn (7,500 INR)');
  });

  it('accepts a plan that fits, stay included', () => {
    expect(
      budgetIssues(plan('Hotel Padmini', [1500, 2000, 3000]), request, guide),
    ).toEqual([]);
  });

  it('never lets a plan go over, not even by a little', () => {
    // 9,000 stay + 11,500 = 20,500: the old 10% tolerance let this through.
    expect(
      budgetIssues(plan('Hotel Padmini', [6000, 5500]), request, guide)[0],
    ).toContain('500 INR over the budget of 20,000 INR');
  });

  it('asks for cheaper activities when the stay fits but the rest does not', () => {
    const issues = budgetIssues(
      plan('Hotel Padmini', [8000, 7000]),
      request,
      guide,
    );

    // Padmini fits, so it isn't swapped; (20,000 - 9,000) x 0.92 cushion.
    expect(issues).toEqual([
      expect.stringContaining('over the budget'),
      expect.stringContaining('under about 10,120 INR'),
    ]);
  });

  it('counts getting there and back too', () => {
    const issues = budgetIssues(plan('Hotel Padmini', [1000]), request, guide, {
      title: 'Fly to Dehradun',
      fareHigh: 12000,
    });

    expect(issues[0]).toContain('travel 12,000');
    expect(issues[0]).toContain('2,000 INR over the budget');
  });

  it('flags a plan over budget even when no stay fits', () => {
    const tight = guideBudget({
      ...trip,
      budget: 5000,
      hotels: [hotel('Hotel Padmini', 3000)],
    });

    expect(
      budgetIssues(plan('Hotel Padmini', [100]), { budget: 5000 }, tight)[0],
    ).toContain('hard limit');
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
          total: 20000,
          travel: 0,
          remaining: 20000,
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
    expect(prompt).toContain('HARD LIMIT');
    expect(prompt).toContain('at most about 10000 INR');
    expect(prompt).toContain('about 2750 INR per day');
  });

  it('builds around the chosen way there, its fare already set aside', () => {
    const prompt = buildPlannerPrompt({
      request: {
        destination: 'Mussoorie',
        startDate: trip.startDate,
        endDate: trip.endDate,
        currency: 'INR',
        travelers: 2,
        interests: [],
        budget: 30000,
        origin: 'Mumbai',
      },
      grounding: {
        restaurants: [],
        places: [],
        hotels: [],
        journey: { from: 'Mumbai', mode: 'train', straightKm: 1380 },
        travel: {
          title: 'Overnight train to Dehradun, then cab',
          mode: 'train',
          legs: [
            { mode: 'train', from: 'Mumbai', to: 'Dehradun (DDN)', hours: 22 },
            { mode: 'cab', from: 'Dehradun', to: 'Mussoorie', hours: 1.5 },
          ],
          hoursOneWay: 24,
          fareHigh: 7000,
          headline:
            'Mussoorie has no railway station; Dehradun is the gateway.',
        },
        budget: {
          total: 30000,
          travel: 7000,
          remaining: 23000,
          nights: 3,
          stayLimit: 11500,
          dailySpend: 2875,
          tight: false,
        },
      },
    });

    expect(prompt).toContain('Dehradun is the gateway');
    expect(prompt).toContain('train from Mumbai to Dehradun (DDN)');
    expect(prompt).toContain('ALREADY set aside');
    expect(prompt).toContain('so 23000 INR is left');
  });
});

describe('checkFeasibility', () => {
  // Mumbai to Mussoorie, 4 days (3 nights), 2 travelers, 30,000 INR.
  const request = {
    budget: 30000,
    startDate: '2026-11-10',
    endDate: '2026-11-13',
    travelers: 2,
    stayType: 'hotel' as const,
  };
  const travelOption = (
    id: string,
    mode: TravelOption['mode'],
    fareHigh: number,
    recommended = false,
  ): TravelOption => ({
    id,
    mode,
    title: mode === 'flight' ? 'Fly to Dehradun' : 'Train to Dehradun',
    legs: [],
    hoursOneWay: mode === 'flight' ? 5 : 24,
    fareLow: fareHigh * 0.7,
    fareHigh,
    why: '',
    caveats: [],
    recommended,
  });
  const options = (chosenId: string) => ({
    hotels: { status: 'ok' as const, items: [hotel('Mall Road Inn', 2500)] },
    travel: {
      status: 'ok' as const,
      chosenId,
      items: [
        travelOption('train', 'train', 7000),
        travelOption('flight', 'flight', 26000, true),
      ],
    },
    costFloor: { dailyPerPerson: 700 },
  });

  it('says a flying trip is impossible, why, and what would work', () => {
    const result = checkFeasibility(request, options('flight'))!;

    // 26,000 flights + 7,500 stay + 700 x 2 x 4 days.
    expect(result.minimum).toBe(39100);
    expect(result.fits).toBe(false);
    expect(result.shortBy).toBe(9100);
    expect(result.reasons[0]).toContain('9,100 more than your budget');
    expect(result.reasons[1]).toContain('Getting there and back alone');
    expect(result.fixes).toEqual([
      {
        kind: 'travel',
        travelId: 'train',
        title: 'Train to Dehradun',
        minimum: 20100,
      },
      { kind: 'budget_stay' },
      { kind: 'raise_budget', budget: 40000 },
    ]);
  });

  it('fits by train', () => {
    const result = checkFeasibility(request, options('flight'), 'train')!;

    expect(result).toMatchObject({ fits: true, minimum: 20100, fixes: [] });
  });

  it('suggests a shorter trip when that alone would fit', () => {
    const result = checkFeasibility(
      { ...request, budget: 18000 },
      options('train'),
    )!;

    // 4 days needs 20,100; 3 days: 7,000 + 5,000 + 4,200 = 16,200.
    expect(result.fixes).toContainEqual({
      kind: 'shorter',
      days: 3,
      minimum: 16200,
    });
  });

  it("doesn't judge a budget stay by hotel prices", () => {
    const result = checkFeasibility(
      { ...request, stayType: 'budget' },
      options('train'),
    )!;

    expect(result.lines.map((l) => l.kind)).toEqual(['travel', 'daily']);
  });

  it('has nothing to say without a budget', () => {
    expect(
      checkFeasibility({ ...request, budget: null }, options('train')),
    ).toBeNull();
  });
});
