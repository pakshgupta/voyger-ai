import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import type { TripOptions } from '../options/trip-options.types';
import { groundPlan, MIN_RESTAURANTS_TO_ENFORCE } from './plan-grounding';

const restaurant = (id: string, name: string) => ({
  id,
  name,
  mapsUrl: '',
  source: 't',
});

const options = (
  restaurantCount = MIN_RESTAURANTS_TO_ENFORCE,
): TripOptions => ({
  hotels: { status: 'empty', items: [] },
  restaurants: {
    status: 'ok',
    items: [
      restaurant('fsq-1', 'Trattoria Da Enzo'),
      restaurant('fsq-2', 'Solar de Lisboa - Cozinha Tradicional'),
      restaurant('fsq-3', 'Roscioli Caffè'),
      restaurant('fsq-4', 'Pizzeria Ai Marmi'),
      restaurant('fsq-5', 'Armando al Pantheon'),
    ].slice(0, restaurantCount),
  },
  places: {
    status: 'ok',
    items: [{ id: 'g-9', name: 'Colosseum', mapsUrl: '', source: 'g' }],
  },
  flights: { status: 'needs_origin', items: [] },
  weather: { status: 'empty', items: [] },
});

const act = (title: string, venueId: string | null, description = '') => ({
  time: '09:00',
  title,
  description,
  estimatedCost: null,
  venueId,
});

const plan = (activities: ReturnType<typeof act>[]): PlannerPlanInput => ({
  tripTitle: 'Rome',
  destination: 'Rome',
  summary: '',
  stay: null,
  itinerary: [{ day: 1, title: 'Day 1', summary: '', activities }],
  estimatedBudget: null,
  travelTips: [],
  packingHighlights: [],
});

const ids = (p: PlannerPlanInput) =>
  p.itinerary[0].activities.map((a) => a.venueId);

describe('groundPlan', () => {
  it('maps short ids to the listed venues, when the activity names them', () => {
    const { plan: grounded, report } = groundPlan(
      plan([
        act('Dinner at Trattoria Da Enzo', 'r1'),
        act('Colosseum tour', 'p1'),
      ]),
      options(),
    );

    expect(ids(grounded)).toEqual(['fsq-1', 'g-9']);
    expect(report).toMatchObject({ verified: 2, repaired: 0, invalidIds: 0 });
  });

  it('drops a made-up id, and repairs by name when it can', () => {
    const { plan: grounded, report } = groundPlan(
      plan([
        act('Lunch at Pizzeria Ai Marmi', 'r99'),
        act('Walk along the Tiber', 'p7'),
      ]),
      options(),
    );

    expect(ids(grounded)).toEqual(['fsq-4', null]);
    expect(report).toMatchObject({ verified: 1, repaired: 1, invalidIds: 2 });
  });

  it('does not trust a real id on an activity somewhere else', () => {
    const { plan: grounded } = groundPlan(
      plan([act('Dinner at Osteria Inventata', 'r1')]),
      options(),
    );

    expect(ids(grounded)).toEqual([null]);
  });

  it('matches the main part of a long listing name', () => {
    const { plan: grounded } = groundPlan(
      plan([act('Dinner at Solar de Lisboa', null)]),
      options(),
    );

    expect(ids(grounded)).toEqual(['fsq-2']);
  });

  it('sends back meals at unlisted restaurants when the list is long enough', () => {
    const { issues, report } = groundPlan(
      plan([
        act('Breakfast at Roscioli Caffè', 'r3'),
        act('Dinner at Osteria Inventata', null),
        act('Colosseum', 'p1'),
      ]),
      options(),
    );

    expect(report.unlistedMeals).toBe(1);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('Day 1: "Dinner at Osteria Inventata"');
  });

  it('allows unlisted meals when there are too few listed restaurants', () => {
    const { issues, report } = groundPlan(
      plan([act('Dinner at Osteria Inventata', null)]),
      options(MIN_RESTAURANTS_TO_ENFORCE - 1),
    );

    expect(report.unlistedMeals).toBe(1);
    expect(issues).toEqual([]);
  });

  it('accepts listed ids it already resolved (idempotent)', () => {
    const first = groundPlan(
      plan([act('Dinner at Trattoria Da Enzo', 'r1')]),
      options(),
    );
    const again = groundPlan(first.plan, options());

    expect(ids(again.plan)).toEqual(['fsq-1']);
    expect(again.report.invalidIds).toBe(0);
  });

  it('verifies nothing without options', () => {
    const { plan: grounded, issues } = groundPlan(
      plan([act('Dinner at Trattoria Da Enzo', 'r1')]),
      null,
    );

    expect(ids(grounded)).toEqual([null]);
    expect(issues).toEqual([]);
  });
});
