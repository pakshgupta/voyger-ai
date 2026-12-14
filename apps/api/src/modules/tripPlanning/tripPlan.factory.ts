import { BadRequestException, Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  ActivityCategory,
  ActivitySource,
  ActivityStatus,
  ActivityType,
} from 'src/models/activity/activity.enums';
import { TripDayStatus } from 'src/models/day/tripDay.enums';
import { TripStayStatus } from 'src/models/stay/tripStay.enums';
import { TripStatus, TripVisibility } from 'src/models/trip/trip.enums';
import { slotOf } from './day-layout';
import type { ReviewTripPlanInput } from './schema/review-trip-plan.schema';
import type { PlanContextInput, TripPlanDocuments } from './tripPlan.types';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const DEFAULT_DAY_START_MINUTES = 9 * 60;
const DEFAULT_SLOT_MINUTES = 120;
const DEFAULT_DURATION_MINUTES = 60;

/** Stored when the caller has no Google place id for the destination. */
export const UNRESOLVED_PLACE_ID = 'unresolved';

const TITLE_MAX = 120;
const TEXT_MAX = 1000;

// First matching rule wins; anything unmatched becomes OTHER / CUSTOM.
const ACTIVITY_RULES: Array<{
  pattern: RegExp;
  category: ActivityCategory;
  type: ActivityType;
}> = [
  {
    pattern: /\bcheck[- ]?in\b/i,
    category: ActivityCategory.ACCOMMODATION,
    type: ActivityType.HOTEL_CHECKIN,
  },
  {
    pattern: /\bcheck[- ]?out\b/i,
    category: ActivityCategory.ACCOMMODATION,
    type: ActivityType.HOTEL_CHECKOUT,
  },
  {
    pattern: /\b(flight|airport)\b/i,
    category: ActivityCategory.TRANSPORT,
    type: ActivityType.FLIGHT,
  },
  {
    pattern: /\btrain\b/i,
    category: ActivityCategory.TRANSPORT,
    type: ActivityType.TRAIN,
  },
  {
    pattern: /\b(cafe|coffee)\b/i,
    category: ActivityCategory.FOOD,
    type: ActivityType.CAFE,
  },
  {
    pattern: /\b(breakfast|brunch|lunch|dinner|restaurant|food|eat)\b/i,
    category: ActivityCategory.FOOD,
    type: ActivityType.RESTAURANT,
  },
  {
    pattern: /\b(museum|gallery|exhibit)/i,
    category: ActivityCategory.CULTURE,
    type: ActivityType.MUSEUM,
  },
  {
    pattern: /\b(temple|shrine|church|cathedral|mosque)\b/i,
    category: ActivityCategory.CULTURE,
    type: ActivityType.TEMPLE,
  },
  {
    pattern: /\b(park|garden)\b/i,
    category: ActivityCategory.NATURE,
    type: ActivityType.PARK,
  },
  {
    pattern: /\bbeach\b/i,
    category: ActivityCategory.NATURE,
    type: ActivityType.BEACH,
  },
  {
    pattern: /\b(hike|hiking|trek)\b/i,
    category: ActivityCategory.ADVENTURE,
    type: ActivityType.HIKE,
  },
  {
    pattern: /\b(shop|shopping|market|mall)\b/i,
    category: ActivityCategory.SHOPPING,
    type: ActivityType.SHOPPING,
  },
  {
    pattern: /\b(walk|stroll)\b/i,
    category: ActivityCategory.RELAXATION,
    type: ActivityType.WALK,
  },
];

/**
 * Pure mapper from an AI/user-reviewed plan to the Trip -> TripStay -> TripDay
 * -> Activity document graph. It performs no I/O, so the result can be
 * persisted atomically by whichever strategy the database supports.
 */
@Injectable()
export class TripPlanFactory {
  build(
    ownerUserId: string,
    input: ReviewTripPlanInput,
    context?: PlanContextInput,
  ): TripPlanDocuments {
    const { plan } = input;
    const totalDays = daysBetween(input.startDate, input.endDate);

    if (plan.itinerary.length > totalDays) {
      throw new BadRequestException(
        `Plan has ${plan.itinerary.length} days but the trip only spans ${totalDays}`,
      );
    }

    const tripId = new Types.ObjectId();
    const stayId = new Types.ObjectId();
    const googlePlaceId = input.googlePlaceId ?? UNRESOLVED_PLACE_ID;

    const days: TripPlanDocuments['days'] = [];
    const activities: TripPlanDocuments['activities'] = [];

    const itinerary = [...plan.itinerary].sort((a, b) => a.day - b.day);

    itinerary.forEach((planDay, index) => {
      const dayNumber = index + 1;
      const date = new Date(input.startDate.getTime() + index * DAY_MS);
      const dayId = new Types.ObjectId();

      let cursor = DEFAULT_DAY_START_MINUTES;
      planDay.activities.forEach((planActivity, activityIndex) => {
        const startMinutes = parseTimeOfDay(planActivity.time) ?? cursor;
        const start = new Date(date.getTime() + startMinutes * MINUTE_MS);
        const end = new Date(
          start.getTime() + DEFAULT_DURATION_MINUTES * MINUTE_MS,
        );
        cursor = Math.max(cursor, startMinutes) + DEFAULT_SLOT_MINUTES;

        const { category, type } = classify(
          `${planActivity.title} ${planActivity.description}`,
        );

        activities.push({
          _id: new Types.ObjectId(),
          tripDayId: dayId,
          // The planner has no place lookup yet; clients can resolve later.
          googlePlaceId,
          bookingId: null,
          // Already checked against the run's options (plan-grounding.ts).
          venueId: planActivity.venueId ?? null,
          title: clip(planActivity.title, TITLE_MAX),
          description: clip(planActivity.description, TEXT_MAX),
          category,
          type,
          source: ActivitySource.AI,
          status: ActivityStatus.PLANNED,
          startTime: start,
          endTime: end,
          estimatedDuration: DEFAULT_DURATION_MINUTES,
          estimatedCost: {
            amount: Math.max(0, planActivity.estimatedCost ?? 0),
            currency: input.currency,
          },
          isFlexible: true,
          timeOfDay: slotOf(startMinutes),
          isCompleted: false,
          coverMediaId: null,
          sortOrder: activityIndex + 1,
        });
      });

      days.push({
        _id: dayId,
        stayId,
        date,
        dayNumber,
        title: clip(planDay.title, TITLE_MAX),
        summary: clip(planDay.summary, TEXT_MAX),
        status: TripDayStatus.PLANNED,
        totalActivities: planDay.activities.length,
        estimatedWalkingDistance: 0,
        estimatedTravelTime: 0,
        sortOrder: dayNumber,
        isFlexible: false,
      });
    });

    const stay = {
      _id: stayId,
      tripId,
      googlePlaceId,
      stayLocationId: null,
      title: clip(plan.destination, TITLE_MAX),
      description: clip(plan.summary, TEXT_MAX),
      arrivalDate: input.startDate,
      departureDate: input.endDate,
      status: TripStayStatus.PLANNED,
      totalDays: days.length,
      totalActivities: activities.length,
      sortOrder: 1,
      planningNotes: formatPlanningNotes(
        plan.travelTips,
        plan.packingHighlights,
        plan.stay,
      ),
    };

    const trip = {
      _id: tripId,
      ownerUserId: new Types.ObjectId(ownerUserId),
      title: clip(plan.tripTitle, TITLE_MAX),
      destination: clip(plan.destination, TITLE_MAX),
      description: clip(plan.summary, TEXT_MAX),
      // No Place collection exists yet; without one, mint a stand-in id.
      primaryPlaceId: new Types.ObjectId(input.primaryPlaceId),
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.confirm ? TripStatus.CONFIRMED : TripStatus.DRAFT,
      visibility: input.visibility ?? TripVisibility.PRIVATE,
      totalTravelers: input.travelers,
      totalStays: 1,
      totalDays: days.length,
      totalActivities: activities.length,
      planningVersion: 1,
    };

    return {
      trip,
      stays: [stay],
      days,
      activities,
      ...(context && {
        context: {
          _id: new Types.ObjectId(),
          tripId,
          ownerUserId: trip.ownerUserId,
          currency: input.currency,
          stay: plan.stay ?? null,
          options: context.options,
          picks: context.picks,
          version: 1,
        },
      }),
    };
  }
}

function daysBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

function clip(value: string, max: number): string {
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
}

export function classify(text: string) {
  const rule = ACTIVITY_RULES.find(({ pattern }) => pattern.test(text));
  return {
    category: rule?.category ?? ActivityCategory.OTHER,
    type: rule?.type ?? ActivityType.CUSTOM,
  };
}

/** Parses "09:30", "9am", "2:15 PM" into minutes since midnight. */
function parseTimeOfDay(value: string): number | null {
  const match = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(value.trim());
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toLowerCase();

  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
}

function formatPlanningNotes(
  tips: string[],
  packing: string[],
  stay?: { name: string; reason: string } | null,
): string | null {
  const sections = [
    stay
      ? `Where you're staying:
- ${stay.name}: ${stay.reason}`
      : '',
    tips.length ? `Travel tips:\n${tips.map((t) => `- ${t}`).join('\n')}` : '',
    packing.length
      ? `Packing highlights:\n${packing.map((p) => `- ${p}`).join('\n')}`
      : '',
  ].filter(Boolean);

  return sections.length ? sections.join('\n\n') : null;
}
