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
  /** `ref` is the short id the model returns as an activity's venueId. */
  restaurants: {
    ref?: string;
    name: string;
    cuisines?: string[];
    rating?: number;
    priceLevel?: number;
  }[];
  places: { ref?: string; name: string; types?: string[]; rating?: number }[];
  hotels: {
    name: string;
    rating?: number;
    priceDisplay?: string;
    /** Per night for the party, in the trip currency. */
    nightly?: number;
    /** For the whole stay, in the trip currency. */
    stay?: number;
    /** The stay leaves enough of the budget for everything else. */
    fits?: boolean;
    /** hostel / guest_house: budget stays, usually without a listed price. */
    category?: 'hotel' | 'hostel' | 'guest_house';
    /** Straight-line km from the destination's centre, when known. */
    centreKm?: number;
  }[];
  /** Getting there, as the traveler said. */
  journey?: {
    from: string;
    mode: 'flight' | 'train' | 'bus' | 'own_vehicle' | 'unsure';
    straightKm: number | null;
    /** About how long it takes one way over land; null when unknown. */
    hours?: number | null;
  };
  /**
   * The way there and back the plan is built around, already chosen, with
   * its fare (counted in the budget separately from the activities).
   */
  travel?: {
    title: string;
    mode: string;
    legs: {
      mode: string;
      from: string;
      to: string;
      hours: number;
      note?: string;
    }[];
    hoursOneWay: number;
    /** Whole group, round trip, trip currency: the amount set aside. */
    fareHigh: number;
    headline?: string;
  };
  /** Where they'll sleep: a hotel, a budget stay, or nothing to book. */
  stayType?: 'hotel' | 'budget' | 'none';
  /** Worked-out budget figures, when the traveler gave a budget. */
  budget?: {
    /** The traveler's whole budget. */
    total: number;
    /** Set aside for travel there and back. */
    travel: number;
    /** What's left for the stay, meals, tickets and local transport. */
    remaining: number;
    nights: number;
    stayLimit: number;
    dailySpend: number;
    tight: boolean;
    cheapest?: { name: string; stay: number; centreKm?: number };
  };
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

/** A journey this long takes most of a day: day 1 is for travelling. */
const LONG_JOURNEY_HOURS = 8;

/** Longer than this, the traveler has to leave the day before. */
const OVERNIGHT_JOURNEY_HOURS = 16;

/** A stay further than this from the centre needs a daily commute. */
const FAR_FROM_CENTRE_KM = 12;

/** A stay in one place this long gets a day trip or two. */
const DAY_TRIP_MIN_DAYS = 5;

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
        ? `- Budget: ${request.budget} ${currency} for the whole trip and the whole group, INCLUDING the hotel`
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
      '- The stay is costed separately: never put its price on a check-in or check-out activity (use null there).',
      request.budget
        ? `- The hotel stay plus all activity costs must fit within the ${request.budget} ${currency} budget.`
        : '',
      '- Do not invent facts. Only name places you are confident exist in this destination.',
    ]
      .filter(Boolean)
      .join('\n'),
  ];

  if (grounding) {
    const money = (n: number) => `${Math.round(n)} ${currency}`;
    const hotelLine = (h: PlannerGrounding['hotels'][number]) => {
      const kind =
        h.category === 'hostel'
          ? ' (hostel)'
          : h.category === 'guest_house'
            ? ' (guest house / homestay)'
            : '';
      const price =
        h.nightly !== undefined && h.stay !== undefined
          ? `, ${money(h.nightly)} per night = ${money(h.stay)} for the stay`
          : h.priceDisplay
            ? `, listed at ${h.priceDisplay} (currency as listed, not converted)`
            : ', price not listed (estimate it if you recommend it)';
      const fit =
        h.fits === undefined
          ? ''
          : h.fits
            ? ' [FITS BUDGET]'
            : ' [OVER BUDGET]';
      const where =
        h.centreKm === undefined
          ? ''
          : h.centreKm > FAR_FROM_CENTRE_KM
            ? `, ${h.centreKm} km from the centre [FAR]`
            : `, ${h.centreKm} km from the centre`;
      return `${h.name}${kind}${stars(h.rating)}${price}${where}${fit}`;
    };

    const ref = (r?: string) => (r ? `[${r}] ` : '');

    sections.push(
      [
        '## Real places to build the plan from',
        'These venues come from live data, so they exist and are open. Build meals and sightseeing from them.',
        '- When an activity is at a listed venue, use its name in the title and set venueId to its id in brackets (e.g. "r3"). Never make up an id.',
        '- Every breakfast, lunch and dinner is at a listed restaurant, unless there are too few to go round; only then name another real, well-known restaurant, with venueId null.',
        '- Add other well-known real landmarks only if you need more, with venueId null. Travel, check-in and free walks also have venueId null.',
        '',
        'Restaurants:',
        bulletList(
          grounding.restaurants.map(
            (r) =>
              `${ref(r.ref)}${r.name}${r.cuisines?.length ? ` (${r.cuisines.join(', ')})` : ''}${stars(r.rating)}`,
          ),
        ),
        '',
        'Things to do:',
        bulletList(
          grounding.places.map(
            (p) =>
              `${ref(p.ref)}${p.name}${p.types?.length ? ` (${p.types.join(', ')})` : ''}${stars(p.rating)}`,
          ),
        ),
        '',
        ...(grounding.stayType === 'none'
          ? []
          : [
              grounding.stayType === 'budget'
                ? 'Places to stay. The traveler wants a BUDGET stay: recommend ONE hostel or guest house (copy its name exactly into "stay") unless none suits; plan days around it; day 1 can start with check-in:'
                : 'Places the traveler may stay at. Recommend ONE of them in "stay" (copy its name exactly) and plan days around it; day 1 can start with check-in:',
              bulletList(grounding.hotels.map(hotelLine)),
              ...(grounding.hotels.some(
                (h) => (h.centreKm ?? 0) > FAR_FROM_CENTRE_KM,
              )
                ? [
                    '',
                    'A stay marked [FAR] is well outside the centre (often by the airport or a highway). Prefer one closer in at a similar price; if you do recommend a [FAR] one, add the daily trip into the centre as an activity with its cost, and say why in the stay reason.',
                  ]
                : []),
            ]),
      ].join('\n'),
    );
  }

  const journey = grounding?.journey;
  const stayType = grounding?.stayType ?? request.stayType ?? 'hotel';

  if (journey) {
    const distance =
      journey.straightKm !== null
        ? `${journey.from} is about ${journey.straightKm} km away in a straight line; the road is longer, especially in hills, so estimate the real road distance`
        : 'distance unknown';
    const how: Record<string, string> = {
      own_vehicle: `They drive their own car or bike (${distance}). Add a "Drive from ${journey.from}" activity at the start of day 1 and a drive back at the end of the last day, each with the estimated fuel and tolls for the group; mention parking where it matters. Get around by driving or walking.`,
      train: `They take the train from ${journey.from} (${distance}). Add the train journey on day 1 and the return on the last day, with an estimated fare for the group, and the local transfer to the station.`,
      bus: `They take the bus from ${journey.from} (${distance}). Add the bus journey on day 1 and the return on the last day, with an estimated fare for the group.`,
      flight: `They fly from ${journey.from}. Use the flight options when given; add getting from the airport.`,
      unsure: `They haven't decided how to get there from ${journey.from} (${distance}). Pick the most sensible and affordable way for that distance, add it on day 1 and the last day with an estimated cost, and name it in the summary.`,
    };

    const hours = journey.hours ?? null;
    const lastDay = days.length;
    const travel = grounding?.travel;
    const legs = travel?.legs
      .map(
        (l) =>
          `${l.mode.replace('_', ' ')} from ${l.from} to ${l.to} (~${l.hours} h)${l.note ? `: ${l.note}` : ''}`,
      )
      .join('; then ');

    sections.push(
      [
        '## Getting there',
        ...(travel
          ? [
              ...(travel.headline ? [`- ${travel.headline}`] : []),
              `- The traveler is going this way, already chosen: ${travel.title}. One way: ${legs}. The return is the same in reverse.`,
              `- Its fare (${Math.round(travel.fareHigh)} ${currency} for the group, there and back) is ALREADY set aside in the budget. Add the outbound legs as activities at the start of day 1 and the return legs at the end of day ${lastDay}, with estimatedCost null for those legs so they aren't counted twice.`,
              '- Never route them through a different airport or station than the one above.',
            ]
          : [
              `- ${how[journey.mode]}`,
              '- Travel costs count towards the budget.',
            ]),
        ...(hours !== null && hours >= OVERNIGHT_JOURNEY_HOURS
          ? [
              `- The journey takes about ${hours} hours each way, more than a day. Day 1 starts with ARRIVAL after an overnight journey (put the arrival as day 1's first activity, with the fare), then check-in and a light, nearby plan. Say in travelTips that they must leave the day before the trip starts.`,
              `- Day ${lastDay} is a departure day: only a morning activity near the stay, then the return journey. Say in travelTips that they get home the day after.`,
            ]
          : hours !== null && hours >= LONG_JOURNEY_HOURS
            ? [
                `- The journey takes about ${hours} hours each way. Day 1 is mostly travel: plan nothing at the destination before a realistic arrival time, then only check-in, dinner and something close by.`,
                `- On day ${lastDay}, plan only what fits before the return departure, leaving time to reach the station or stop.`,
              ]
            : []),
      ].join('\n'),
    );
  }

  if (stayType === 'none') {
    sections.push(
      [
        '## No stay to book',
        '- The traveler doesn\'t need a place to stay (day trips, or staying with friends or family). Set "stay" to null and don\'t plan a check-in.',
        journey?.straightKm !== null &&
        journey?.straightKm !== undefined &&
        journey.straightKm <= 60
          ? `- ${journey.from} is close, so plan each day as a day trip that starts from and ends back at ${journey.from}.`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  if (days.length >= DAY_TRIP_MIN_DAYS && stayType !== 'none') {
    const trips = days.length >= 9 ? 'two or three' : 'one or two';

    sections.push(
      [
        '## Day trips',
        `- ${days.length} days is long for one place. Include ${trips} full-day trips to well-known places within about 150 km by road, returning to the stay the same night, on days that aren't the first or last.`,
        '- Give the transport for each day trip its own activity with an estimated cost for the group (shared or public transport on a small budget).',
        '- Name the day trips in the summary.',
      ].join('\n'),
    );
  }

  if (request.budget) {
    sections.push(
      [
        '## Planning for the budget',
        '- Plan what this budget can really buy; never assume more money. Going over the budget is never acceptable.',
        "- On a small budget, favour street food and local eateries, free viewpoints, walks, parks, temples and markets, and shared or public transport. A good trip doesn't need to be expensive.",
        '- Give every activity a realistic cost; use null only when it is truly free.',
      ].join('\n'),
    );
  }

  if (request.budget && grounding?.budget && stayType !== 'none') {
    const b = grounding.budget;
    const money = (n: number) => `${Math.round(n)} ${currency}`;

    sections.push(
      [
        '## Budget, worked out',
        `- Total: ${money(b.total)} for ${b.nights} nights, everything included. This is a HARD LIMIT, never a target: the plan must cost less.`,
        b.travel > 0
          ? `- ${money(b.travel)} is set aside for travel there and back, so ${money(b.remaining)} is left for the stay, meals, tickets and local transport.`
          : '',
        `- Aim for the stay plus all activities to come to about ${money(b.remaining * 0.92)} or less, leaving a small cushion, while still giving the best trip this money can buy.`,
        `- The stay should cost at most about ${money(b.stayLimit)}. Recommend a hotel marked [FITS BUDGET]; prefer the best-rated one that fits.`,
        `- That leaves about ${money(b.dailySpend)} per day for the whole group's meals, tickets and transport. Choose restaurants and activities in that range (street food, local cafes, free viewpoints and walks are good).`,
        b.tight && b.cheapest
          ? `- No listed hotel fits: the cheapest, ${b.cheapest.name}, costs ${money(b.cheapest.stay)} for the stay${(b.cheapest.centreKm ?? 0) > FAR_FROM_CENTRE_KM ? ` but is ${b.cheapest.centreKm} km from the centre; compare it with the cheapest one closer in, counting the daily travel` : ''}. Recommend the cheaper overall and keep everything else as cheap as possible.`
          : '',
        '- Never quote a price in the summary or stay reason that differs from the figures above.',
        "- Don't say in the summary whether the plan fits the budget, or call it tight: the app shows the real totals beside it.",
      ]
        .filter(Boolean)
        .join('\n'),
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
