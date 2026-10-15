import {
  ReminderTargetType,
  ReminderType,
} from '../../models/reminder/reminder.enums';
import {
  placeName,
  planTripReminders,
  type TripReminderInput,
} from './trip-reminders.plan';

const input: TripReminderInput = {
  userId: 'u1',
  tripId: 't1',
  title: 'Autumn in Kyoto',
  destination: 'Kyoto, Japan',
  timeZone: 'Asia/Tokyo',
  startDate: '2026-11-02',
  endDate: '2026-11-03',
  days: [
    {
      date: '2026-11-03',
      dayNumber: 2,
      title: 'Arashiyama',
      activities: [
        { title: 'Bamboo grove', minutes: 7 * 60 },
        { title: 'Tenryu-ji', minutes: 9 * 60 },
      ],
    },
    {
      date: '2026-11-02',
      dayNumber: 1,
      title: 'Temples of the east',
      activities: [
        { title: 'Lunch at Okutan', minutes: 12 * 60 },
        { title: 'Kiyomizu-dera', minutes: 9 * 60 + 30 },
        { title: 'Yasaka shrine', minutes: 15 * 60 },
        { title: 'Gion walk', minutes: 18 * 60 },
      ],
    },
  ],
};

const longAgo = new Date('2026-01-01T00:00:00Z');

describe('planTripReminders', () => {
  it('plans the evening before, each morning and a reflection after', () => {
    const reminders = planTripReminders(input, longAgo);

    expect(reminders.map((r) => [r.type, r.triggerAt.toISOString()])).toEqual([
      // 18:00 in Kyoto the day before = 09:00 UTC.
      [ReminderType.TRIP_EVE, '2026-11-01T09:00:00.000Z'],
      // Day 1 starts at 09:30, so the brief is at 08:00 local.
      [ReminderType.DAILY_BRIEF, '2026-11-01T23:00:00.000Z'],
      // Day 2 starts at 07:00: brief an hour earlier, at 06:00 local.
      [ReminderType.DAILY_BRIEF, '2026-11-02T21:00:00.000Z'],
      // 18:00 the day after the trip.
      [ReminderType.TRIP_REFLECTION, '2026-11-04T09:00:00.000Z'],
    ]);

    for (const r of reminders) {
      expect(r).toMatchObject({
        userId: 'u1',
        tripId: 't1',
        targetType: ReminderTargetType.TRIP,
        targetId: 't1',
      });
    }
  });

  it('writes from the plan, in time order', () => {
    const [eve, day1, day2, reflection] = planTripReminders(input, longAgo);

    expect(eve.event).toBe('Kyoto tomorrow');
    expect(eve.description).toBe(
      'Autumn in Kyoto starts tomorrow. First up: Kiyomizu-dera at 09:30. Your plan and the forecast are in Today.',
    );

    expect(day1.event).toBe('Day 1 in Kyoto: Temples of the east');
    expect(day1.description).toBe(
      'Kiyomizu-dera at 09:30, then Lunch at Okutan at 12:00, then Yasaka shrine at 15:00, and 1 more. Open Today for the weather and directions.',
    );

    expect(day2.description).toBe(
      'Bamboo grove at 07:00, then Tenryu-ji at 09:00. Open Today for the weather and directions.',
    );

    expect(reflection.event).toBe('How was Kyoto?');
  });

  it('only returns reminders still to come', () => {
    // Midday on day 1 in Kyoto: the eve and day 1 brief have passed.
    const reminders = planTripReminders(
      input,
      new Date('2026-11-02T03:00:00Z'),
    );

    expect(reminders.map((r) => r.type)).toEqual([
      ReminderType.DAILY_BRIEF,
      ReminderType.TRIP_REFLECTION,
    ]);
  });

  it('copes with a day that has nothing planned', () => {
    const reminders = planTripReminders(
      {
        ...input,
        days: [
          { date: '2026-11-02', dayNumber: 1, title: null, activities: [] },
        ],
      },
      longAgo,
    );

    expect(reminders[0].description).toBe(
      'Autumn in Kyoto starts tomorrow. Your plan and the forecast are in Today.',
    );
    expect(reminders[1]).toMatchObject({
      event: 'Day 1 in Kyoto',
      description: 'Nothing planned today, so take it at your own pace.',
      // 08:00 Kyoto.
      triggerAt: new Date('2026-11-01T23:00:00Z'),
    });
  });

  it('shortens a destination to its place name', () => {
    expect(placeName('Edinburgh, Scotland')).toBe('Edinburgh');
    expect(placeName('Lisbon')).toBe('Lisbon');
  });
});
