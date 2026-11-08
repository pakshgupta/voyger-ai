import { z } from 'zod';
import { DiscoverOutputSchema } from './discover/discover.schema';
import { GettingThereSchema } from './gettingThere/gettingThere.schema';
import { RecommendationOutputSchema } from './recommendation/recommendation.schema';
import { ReflectionOutputSchema } from './reflection/reflection.schema';
import { RethinkOutputSchema } from './rethink/rethink.schema';
import { TravelDNAOutputSchema } from './travelDna/travelDna.schema';
import {
  PlannerPlanInputSchema,
  PlannerResponseSchema,
} from './planner/planner.schema';

/**
 * OpenAI structured outputs reject any field that is `.optional()` or has a
 * `.default()`: every key must be present, with `.nullable()` for "unknown".
 * Such a schema fails every request, which shows up as a 503. This lists the
 * offending paths so the failure message says exactly where.
 */
function nonStrictPaths(schema: z.ZodTypeAny, path: string): string[] {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodDefault) {
    return [path];
  }
  if (schema instanceof z.ZodNullable) {
    return nonStrictPaths(schema.unwrap() as z.ZodTypeAny, path);
  }
  if (schema instanceof z.ZodArray) {
    return nonStrictPaths(schema.element as z.ZodTypeAny, `${path}[]`);
  }
  if (schema instanceof z.ZodObject) {
    return Object.entries(schema.shape as Record<string, z.ZodTypeAny>).flatMap(
      ([key, value]) => nonStrictPaths(value, `${path}.${key}`),
    );
  }

  return [];
}

describe('schemas sent to the AI as structured output', () => {
  const schemas = {
    PlannerResponseSchema,
    ReflectionOutputSchema,
    TravelDNAOutputSchema,
    RecommendationOutputSchema,
    DiscoverOutputSchema,
    RethinkOutputSchema,
    GettingThereSchema,
  };

  it.each(Object.entries(schemas))(
    '%s has no optional or defaulted fields',
    (name, schema) => {
      expect(nonStrictPaths(schema, name)).toEqual([]);
    },
  );

  it('the guard itself catches an optional field', () => {
    const bad = z.object({ a: z.object({ b: z.number().optional() }) });

    expect(nonStrictPaths(bad, 'bad')).toEqual(['bad.a.b']);
  });
});

describe('PlannerPlanInputSchema (plans coming back from a client)', () => {
  const plan = {
    tripTitle: 't',
    destination: 'd',
    summary: 's',
    itinerary: [
      {
        day: 1,
        title: 'Day 1',
        summary: 's',
        activities: [
          { time: '09:00', title: 'a', description: 'd' },
          { time: '10:00', title: 'b', description: 'd', estimatedCost: 12 },
        ],
      },
    ],
    travelTips: [],
    packingHighlights: [],
  };

  it('accepts omitted amounts and normalises them to null', () => {
    const parsed = PlannerPlanInputSchema.parse(plan);

    expect(parsed.estimatedBudget).toBeNull();
    expect(parsed.itinerary[0].activities.map((a) => a.estimatedCost)).toEqual([
      null,
      12,
    ]);
  });

  it('still rejects genuinely malformed plans', () => {
    expect(() =>
      PlannerPlanInputSchema.parse({ ...plan, itinerary: 'nope' }),
    ).toThrow();
    expect(() =>
      PlannerPlanInputSchema.parse({ ...plan, tripTitle: undefined }),
    ).toThrow();
  });
});
