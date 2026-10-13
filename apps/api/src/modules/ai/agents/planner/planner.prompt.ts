import type { PlannerDto } from '../../dto/planner.dto';
import type { PlannerResponse } from './planner.schema';

/** Why a previous draft is being redone: what to fix, and the draft itself. */
export interface PlannerRevision {
  feedback: string[];
  previousPlan?: PlannerResponse;
}

/**
 * Real venues the plan should be built from. They come from live travel data
 * (Google, Foursquare, Tripadvisor), so the model schedules places that
 * exist instead of inventing them.
 */
export interface PlannerGrounding {
  restaurants: {
    name: string;
    cuisines?: string[];
    rating?: number;
    priceLevel?: number;
  }[];
  places: { name: string; types?: string[]; rating?: number }[];
  hotels: { name: string; rating?: number; priceDisplay?: string }[];
  /** Day-by-day weather for the trip dates, when known. */
  weather?: {
    basis: 'forecast' | 'last_year';
    days: {
      date: string;
      summary: string;
      tempMax: number;
      tempMin: number;
      wet: boolean;
    }[];
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Day-by-day calendar so the model can't miscount ("Day 1 — Wed 14 Oct 2026"). */
export function describeDays(startDate: string, endDate: string): string[] {
  const start = new Date(startDate).getTime();
  const total = Math.round((new Date(endDate).getTime() - start) / DAY_MS) + 1;

  return Array.from({ length: total }, (_, index) => {
    const label = new Date(start + index * DAY_MS).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });

    return `Day ${index + 1}: ${label}`;
  });
}

const stars = (rating?: number) => (rating ? `, rated ${rating}` : '');

function bulletList(lines: string[]): string {
  return lines.length
    ? lines.map((line) => `- ${line}`).join('\n')
    : '- (none available)';
}

export function buildPlannerPrompt(input: {
  request: PlannerDto;
  grounding?: PlannerGrounding;
  revision?: PlannerRevision;
}): string {
  const { request, grounding, revision } = input;
  const days = describeDays(request.startDate, request.endDate);
  const currency = request.currency;

  const sections = [
    `Plan a trip to ${request.destination}.`,

    [
      '## Trip',
      `- Dates: ${request.startDate} to ${request.endDate} (${days.length} days)`,
      `- Travelers: ${request.travelers}`,
      request.budget
        ? `- Budget: ${request.budget} ${currency} for the whole trip`
        : '- Budget: flexible',
      `- Currency for every cost: ${currency}`,
      request.interests.length
        ? `- Interests: ${request.interests.join(', ')}`
        : '- Interests: no preference given; offer a balanced mix',
      request.origin ? `- Travelling from: ${request.origin}` : '',
    ]
      .filter(Boolean)
      .join('\n'),

    ['## The days to plan', ...days.map((d) => `- ${d}`)].join('\n'),

    [
      '## Hard requirements',
      `- Return EXACTLY ${days.length} itinerary days, numbered 1 to ${days.length}, one for each day listed above.`,
      '- Every day has 4 to 6 activities in chronological order (the first and last day may have 3 around travel).',
      '- Every activity time is a 24-hour HH:mm clock time such as "09:30". Never "Morning" or "Afternoon".',
      '- Each activity is a specific named place or experience. Never write generic items like "Welcome dinner" or "Explore the city".',
      '- Include breakfast, lunch and dinner across the day, each at a named restaurant.',
      '- Group each day by neighbourhood so travel between activities is short and realistic.',
      '- Spread the interests across the trip and avoid repeating a place on another day.',
      `- Estimated costs are for the whole group in ${currency}; use null when something is free or unknown.`,
      request.budget
        ? `- Keep the total of all activity costs within the ${request.budget} ${currency} budget.`
        : '',
      '- Do not invent facts. Only name places you are confident exist in this destination.',
    ]
      .filter(Boolean)
      .join('\n'),
  ];

  if (grounding) {
    sections.push(
      [
        '## Real places to build the plan from',
        'Prefer these venues (live data). Use them for meals and sightseeing; add other well-known real landmarks only if you need more.',
        '',
        'Restaurants:',
        bulletList(
          grounding.restaurants.map(
            (r) =>
              `${r.name}${r.cuisines?.length ? ` (${r.cuisines.join(', ')})` : ''}${stars(r.rating)}`,
          ),
        ),
        '',
        'Things to do:',
        bulletList(
          grounding.places.map(
            (p) =>
              `${p.name}${p.types?.length ? ` (${p.types.join(', ')})` : ''}${stars(p.rating)}`,
          ),
        ),
        '',
        'Hotels the traveler may stay at. Recommend ONE of them in "stay" (copy its name exactly) and plan days around it; day 1 can start with check-in:',
        bulletList(
          grounding.hotels.map(
            (h) =>
              `${h.name}${stars(h.rating)}${h.priceDisplay ? `, about ${h.priceDisplay}` : ''}`,
          ),
        ),
      ].join('\n'),
    );
  }

  if (grounding?.weather?.days.length) {
    const { basis, days: weatherDays } = grounding.weather;

    sections.push(
      [
        basis === 'forecast'
          ? '## Weather forecast for the trip'
          : '## Weather guide (the same dates last year; not a forecast)',
        ...weatherDays.map(
          (d) =>
            `- ${d.date}: ${d.summary}, ${d.tempMin}-${d.tempMax}°C${d.wet ? ' (WET DAY)' : ''}`,
        ),
        '',
        'Plan with the weather:',
        '- On WET DAYs put most activities indoors (museums, markets, covered sights, food halls, cafes) and keep outdoor sights short or move them to a dry day.',
        '- On dry, warm days favour outdoor sights, viewpoints, parks and walks; avoid long outdoor stretches in the hottest hours above 30°C.',
        '- Mention the weather in that day\'s summary when it shaped the plan (e.g. "Rain is likely, so the afternoon is indoors.").',
      ].join('\n'),
    );
  }

  if (revision?.feedback.length) {
    sections.push(
      [
        '## Fix these problems from the previous draft',
        ...revision.feedback.map((f) => `- ${f}`),
        revision.previousPlan
          ? '\nPrevious draft (keep what works, change what is listed above):\n' +
            JSON.stringify(revision.previousPlan)
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  return sections.join('\n\n');
}
