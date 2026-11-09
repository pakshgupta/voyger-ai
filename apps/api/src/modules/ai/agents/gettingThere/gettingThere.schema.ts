import { z } from 'zod';

/*
 * OpenAI strict mode: every field present, unknowns are null (never
 * `.optional()`). Guarded by strict-schemas.spec.
 */

export const TRAVEL_OPTION_MODES = [
  'flight',
  'train',
  'bus',
  'own_vehicle',
  'cab',
] as const;

export const TravelLegSchema = z.object({
  mode: z.enum([
    'flight',
    'train',
    'bus',
    'cab',
    'shared_taxi',
    'own_vehicle',
    'ferry',
    'local',
  ]),
  from: z.string().describe('Where this leg starts, e.g. "Mumbai (BOM)".'),
  to: z.string().describe('Where this leg ends, e.g. "Dehradun (DED)".'),
  hubCode: z
    .string()
    .nullable()
    .describe(
      'For a flight: the ARRIVAL airport IATA code from the lists. For a train: the ARRIVAL station code from the lists. Otherwise null.',
    ),
  hours: z.number().describe('Typical duration of this leg in hours.'),
  note: z
    .string()
    .nullable()
    .describe(
      'One short practical note (e.g. "Book 3AC; direct overnight trains run daily"), or null. Never guess train names or numbers.',
    ),
  railClass: z
    .enum(['SL', 'CC', '3A', '2A', '1A'])
    .nullable()
    .describe(
      'For a train leg: the class to book (SL sleeper, CC chair car, 3A, 2A, 1A). Otherwise null.',
    ),
  fareLow: z
    .number()
    .describe(
      'This leg only: LOW estimate for the WHOLE GROUP, BOTH DIRECTIONS, in the trip currency.',
    ),
  fareHigh: z
    .number()
    .describe(
      'This leg only: HIGH estimate for the WHOLE GROUP, BOTH DIRECTIONS, in the trip currency.',
    ),
});

export const TravelOptionSchema = z.object({
  mode: z
    .enum(TRAVEL_OPTION_MODES)
    .describe('The main way of travelling for this option.'),
  title: z
    .string()
    .describe(
      'Short, e.g. "Fly to Dehradun, then cab" or "Overnight train to Dehradun".',
    ),
  legs: z
    .array(TravelLegSchema)
    .describe(
      'One way, origin to the destination itself, in order (include the last-mile road leg).',
    ),
  hoursOneWay: z.number().describe('Door to door, one way, in hours.'),
  fareLow: z
    .number()
    .describe(
      'Realistic LOW estimate for the WHOLE GROUP, ROUND TRIP, all legs, in the trip currency.',
    ),
  fareHigh: z
    .number()
    .describe(
      'Realistic HIGH estimate for the WHOLE GROUP, ROUND TRIP, all legs, in the trip currency. Never below fareLow.',
    ),
  why: z.string().describe('One sentence: who this option suits.'),
  caveats: z
    .array(z.string())
    .describe(
      '0 to 3 honest downsides (overnight, few seats, hill road, weather).',
    ),
});

export const GettingThereSchema = z.object({
  headline: z
    .string()
    .describe(
      'One sentence on how the destination is reached, e.g. "Mussoorie has no airport or railway station; the gateway is Dehradun, about 35 km by hill road."',
    ),
  destinationHasAirport: z.boolean(),
  destinationHasStation: z.boolean(),
  options: z
    .array(TravelOptionSchema)
    .describe('2 to 4 genuinely different, practical options, cheapest first.'),
  recommendedIndex: z
    .number()
    .describe(
      'Index into options of the best value-for-money choice for this traveler.',
    ),
});

export type TravelLeg = z.infer<typeof TravelLegSchema>;
export type TravelOptionDraft = z.infer<typeof TravelOptionSchema>;
export type GettingThereResponse = z.infer<typeof GettingThereSchema>;
