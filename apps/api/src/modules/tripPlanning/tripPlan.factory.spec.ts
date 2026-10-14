import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ActivityType } from 'src/models/activity/activity.enums';
import { TripStatus } from 'src/models/trip/trip.enums';
import {
  ReviewTripPlanSchema,
  type ReviewTripPlanInput,
} from './schema/review-trip-plan.schema';
import { TripPlanFactory, UNRESOLVED_PLACE_ID } from './tripPlan.factory';

function makeInput(
  overrides: Record<string, unknown> = {},
): ReviewTripPlanInput {
  return ReviewTripPlanSchema.parse({
    primaryPlaceId: new Types.ObjectId().toString(),
    googlePlaceId: 'ChIJ-tokyo',
    startDate: '2027-03-10',
    endDate: '2027-03-12',
    travelers: 2,
    plan: {
      tripTitle: 'Tokyo Spring',
      destination: 'Tokyo',
      summary: 'Three days in Tokyo',
      itinerary: [
        {
          day: 2,
          title: 'Day two',
          summary: 'Second',
          activities: [
            { time: '10:00', title: 'Museum visit', description: 'Art' },
          ],
        },
        {
          day: 1,
          title: 'Day one',
          summary: 'First',
          activities: [
            {
              time: '9am',
              title: 'Sushi breakfast',
              description: 'Tsukiji',
              estimatedCost: 30,
            },
            { time: 'late', title: 'Wander', description: 'Streets' },
          ],
        },
      ],
      travelTips: ['Get a Suica card'],
      packingHighlights: [],
    },
    ...overrides,
  });
}

describe('TripPlanFactory', () => {
  const factory = new TripPlanFactory();
  const userId = new Types.ObjectId().toString();

  it('keeps the planning context with the trip, linked to it', () => {
    const options = { hotels: { status: 'empty', items: [] } } as never;
    const picks = { hotelId: 'h1', restaurantIds: [], placeIds: [] };

    const { trip, context } = factory.build(userId, makeInput(), {
      options,
      picks,
    });

    expect(context).toMatchObject({
      tripId: trip._id,
      ownerUserId: trip.ownerUserId,
      options,
      picks,
    });
    expect(factory.build(userId, makeInput()).context).toBeUndefined();
  });

  it('builds a linked trip graph with consistent totals', () => {
    const { trip, stays, days, activities } = factory.build(
      userId,
      makeInput(),
    );

    expect(trip.status).toBe(TripStatus.DRAFT);
    expect(trip).toMatchObject({
      totalStays: 1,
      totalDays: 2,
      totalActivities: 3,
      totalTravelers: 2,
    });
    expect(stays[0].tripId).toEqual(trip._id);
    expect(stays[0].planningNotes).toContain('Get a Suica card');
    expect(days.every((d) => d.stayId?.equals(stays[0]._id))).toBe(true);
    expect(
      activities.filter((a) => a.tripDayId?.equals(days[0]._id)),
    ).toHaveLength(2);
  });

  it('orders days by plan day and assigns consecutive dates', () => {
    const { days } = factory.build(userId, makeInput());

    expect(days.map((d) => d.title)).toEqual(['Day one', 'Day two']);
    expect(days.map((d) => d.dayNumber)).toEqual([1, 2]);
    expect(days[0].date?.toISOString()).toBe('2027-03-10T00:00:00.000Z');
    expect(days[1].date?.toISOString()).toBe('2027-03-11T00:00:00.000Z');
  });

  it('parses times, falls back for unparseable ones, and classifies activities', () => {
    const { activities } = factory.build(userId, makeInput());
    const [breakfast, wander] = activities;

    expect(breakfast.startTime?.toISOString()).toBe('2027-03-10T09:00:00.000Z');
    expect(breakfast.type).toBe(ActivityType.RESTAURANT);
    expect(breakfast.estimatedCost).toEqual({ amount: 30, currency: 'USD' });
    // "late" is unparseable -> slot after the previous activity
    expect(wander.startTime?.toISOString()).toBe('2027-03-10T11:00:00.000Z');
    expect(wander.type).toBe(ActivityType.CUSTOM);
    expect(activities.every((a) => a.endTime! > a.startTime!)).toBe(true);
  });

  it('works without place ids, using stand-ins', () => {
    const input = makeInput({
      primaryPlaceId: undefined,
      googlePlaceId: undefined,
    });
    const { trip, stays, activities } = factory.build(userId, input);

    expect(Types.ObjectId.isValid(trip.primaryPlaceId as Types.ObjectId)).toBe(
      true,
    );
    expect(stays[0].googlePlaceId).toBe(UNRESOLVED_PLACE_ID);
    expect(
      activities.every((a) => a.googlePlaceId === UNRESOLVED_PLACE_ID),
    ).toBe(true);
  });

  it('marks the trip confirmed when requested', () => {
    const { trip } = factory.build(userId, makeInput({ confirm: true }));
    expect(trip.status).toBe(TripStatus.CONFIRMED);
  });

  it('rejects a plan longer than the trip', () => {
    const input = makeInput({ endDate: '2027-03-10' });
    expect(() => factory.build(userId, input)).toThrow(BadRequestException);
  });

  it('clips over-long titles to the model limit', () => {
    const input = makeInput();
    input.plan.tripTitle = 'x'.repeat(300);
    const { trip } = factory.build(userId, input);
    expect(trip.title).toHaveLength(120);
  });
});
