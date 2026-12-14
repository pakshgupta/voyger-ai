import {
  describeDays,
  buildPlannerPrompt,
} from 'src/modules/ai/agents/planner/planner.prompt';
import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import { explicitIataCode } from 'src/modules/ai/providers/flights/airport-resolver.interface';
import {
  budgetIssues,
  planCost,
  tripDays,
  validatePlan,
} from './plan-validation';

const request = {
  startDate: '2026-10-14',
  endDate: '2026-10-21',
  budget: 1000,
};

const act = (time: string, cost: number | null = null) => ({
  time,
  title: 'A real place',
  description: 'd',
  estimatedCost: cost,
  venueId: null,
});

const day = (n: number, acts = [act('09:00'), act('13:00'), act('19:00')]) => ({
  day: n,
  title: `Day ${n}`,
  summary: 's',
  activities: acts,
});

const plan = (days: number): PlannerPlanInput => ({
  tripTitle: 't',
  destination: 'd',
  summary: 's',
  stay: null,
  itinerary: Array.from({ length: days }, (_, i) => day(i + 1)),
  estimatedBudget: null,
  travelTips: [],
  packingHighlights: [],
});

describe('validatePlan', () => {
  it('accepts a complete plan', () => {
    expect(validatePlan(plan(8), request)).toEqual([]);
  });

  it('counts the trip inclusively (14-21 Oct is 8 days)', () => {
    expect(tripDays(request)).toBe(8);
    // The screenshot bug: 7 days for an 8-day trip must be rejected.
    expect(validatePlan(plan(7), request)[0]).toContain(
      '7 days but the trip spans 8',
    );
  });

  it('rejects duplicate or skipped day numbers', () => {
    const dup = plan(3);
    dup.itinerary[2].day = 2;
    expect(
      validatePlan(dup, { ...request, endDate: '2026-10-16' }).join(),
    ).toContain('appears more than once');

    const skipped = plan(3);
    skipped.itinerary[2].day = 5;
    expect(
      validatePlan(skipped, { ...request, endDate: '2026-10-16' }).join(),
    ).toContain('none skipped');
  });

  it('requires enough activities, clock times and chronological order', () => {
    const p = plan(3);
    p.itinerary[0].activities = [
      act('Afternoon'),
      act('Evening'),
      act('Night'),
    ];
    p.itinerary[1].activities = [act('09:00')];
    p.itinerary[2].activities = [act('15:00'), act('09:00'), act('20:00')];

    const issues = validatePlan(p, { ...request, endDate: '2026-10-16' }).join(
      ' | ',
    );

    expect(issues).toContain('Day 1 has times that are not HH:mm');
    expect(issues).toContain('Day 2 has only 1 activities');
    expect(issues).toContain('Day 3 activities are not in time order');
  });

  it('accepts only real 24-hour times', () => {
    for (const bad of ['9:30', '24:00', '12:60', '09.30', '']) {
      const p = plan(1);
      p.itinerary[0].activities[0].time = bad;
      expect(
        validatePlan(p, { ...request, endDate: '2026-10-14' }).join(),
      ).toContain('HH:mm');
    }
  });

  it('checks the budget from the activities, not the model estimate', () => {
    const p = plan(1);
    p.itinerary[0].activities = [
      act('09:00', 600),
      act('13:00', 600),
      act('19:00', 100),
    ];
    p.estimatedBudget = 10; // the model's own (untrustworthy) number is ignored

    expect(planCost(p)).toBe(1300);
    expect(budgetIssues(p, request).join()).toContain('over the budget');
    expect(budgetIssues(p, { budget: undefined })).toEqual([]);
    // The shape checks are separate; the budget is enforced by budgetIssues.
    expect(validatePlan(p, { ...request, endDate: '2026-10-14' })).toEqual([]);
  });
});

describe('planner prompt', () => {
  const base = {
    destination: 'Kanazawa',
    startDate: '2026-10-14',
    endDate: '2026-10-16',
    currency: 'INR',
    travelers: 2,
    interests: ['Food', 'History'],
    budget: 400000,
    origin: 'Delhi',
  };

  it('lists every calendar day so the model cannot miscount', () => {
    expect(describeDays('2026-10-14', '2026-10-16')).toEqual([
      'Day 1: Wed, 14 Oct 2026',
      'Day 2: Thu, 15 Oct 2026',
      'Day 3: Fri, 16 Oct 2026',
    ]);
  });

  it('states the hard requirements, currency and trip facts', () => {
    const prompt = buildPlannerPrompt({ request: base });

    expect(prompt).toContain('EXACTLY 3 itinerary days');
    expect(prompt).toContain('24-hour HH:mm');
    expect(prompt).toContain('Never "Morning"');
    expect(prompt).toContain('400000 INR');
    expect(prompt).toContain('Interests: Food, History');
    expect(prompt).toContain('Travelling from: Delhi');
  });

  it('includes real venues as grounding, and revision feedback with the prior plan', () => {
    const prompt = buildPlannerPrompt({
      request: base,
      grounding: {
        restaurants: [{ name: 'Sushi Z', cuisines: ['Sushi'], rating: 4.8 }],
        places: [{ name: 'Kenrokuen', types: ['Gardens'] }],
        hotels: [{ name: 'Hotel A', priceDisplay: '$100' }],
      },
      revision: { feedback: ['Day 2 has no activities'] },
    });

    expect(prompt).toContain('- Sushi Z (Sushi), rated 4.8');
    expect(prompt).toContain('- Kenrokuen (Gardens)');
    // Without a converted price, the listing is quoted as listed.
    expect(prompt).toContain(
      '- Hotel A, listed at $100 (currency as listed, not converted)',
    );
    expect(prompt).toContain('Fix these problems');
    expect(prompt).toContain('- Day 2 has no activities');
  });

  it('asks for indoor plans on wet days, and labels last-year weather honestly', () => {
    const grounding = {
      restaurants: [],
      places: [],
      hotels: [],
      weather: {
        basis: 'last_year' as const,
        days: [
          {
            date: '2026-11-20',
            summary: 'rain',
            tempMax: 14,
            tempMin: 8,
            wet: true,
          },
          {
            date: '2026-11-21',
            summary: 'clear',
            tempMax: 16,
            tempMin: 7,
            wet: false,
          },
        ],
      },
    };

    const prompt = buildPlannerPrompt({ request: base, grounding });

    expect(prompt).toContain('the same dates last year; not a forecast');
    expect(prompt).toContain('- 2026-11-20: rain, 8-14°C (WET DAY)');
    expect(prompt).not.toContain('2026-11-21: clear, 7-16°C (WET DAY)');
    expect(prompt).toContain('On WET DAYs put most activities indoors');
  });
});

describe('explicitIataCode', () => {
  it('reads a code the traveler typed, otherwise defers to lookup', () => {
    expect(explicitIataCode('DEL')).toBe('DEL');
    expect(explicitIataCode('del')).toBe('DEL');
    expect(explicitIataCode('Delhi (DEL)')).toBe('DEL');
    expect(explicitIataCode('Delhi')).toBeNull();
    expect(explicitIataCode('New Delhi airport')).toBeNull();
  });
});
