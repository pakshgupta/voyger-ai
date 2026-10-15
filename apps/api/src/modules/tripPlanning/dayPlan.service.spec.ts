import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  ActivityStatus,
  TimeOfDay,
} from '../../models/activity/activity.enums';
import { DayPlanService } from './dayPlan.service';

const id = () => new Types.ObjectId();

/** Just enough of a Mongoose query chain for the service. */
function query<T>(result: T) {
  const chain = {
    select: () => chain,
    sort: () => chain,
    lean: () => Promise.resolve(result),
  };
  return chain;
}

const at = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00Z`);

function setup() {
  const userId = id().toString();
  const trip = { _id: id() };
  const stay = { _id: id() };
  const day1 = { _id: id(), date: at('2026-11-02', '00:00'), dayNumber: 1 };
  const day2 = { _id: id(), date: at('2026-11-03', '00:00'), dayNumber: 2 };

  const activity = (
    day: typeof day1,
    title: string,
    start: string,
    extra: Record<string, unknown> = {},
  ) => ({
    _id: id(),
    tripDayId: day._id,
    title,
    startTime: at(day.date.toISOString().slice(0, 10), start),
    estimatedDuration: 60,
    isFlexible: true,
    timeOfDay: null,
    status: ActivityStatus.PLANNED,
    estimatedCost: { amount: 0, currency: 'EUR' },
    ...extra,
  });

  const castle = activity(day1, 'Castle', '09:00');
  const lunch = activity(day1, 'Lunch', '13:00', { isFlexible: false });
  const museum = activity(day2, 'Museum', '10:00');
  const market = activity(day2, 'Market', '15:00');

  const activityModel = {
    find: jest.fn(() => query([castle, lunch, museum, market])),
    bulkWrite: jest.fn(() => Promise.resolve()),
    create: jest.fn(),
  };
  const dayModel = {
    find: jest.fn(() => query([day1, day2])),
    bulkWrite: jest.fn(() => Promise.resolve()),
    updateOne: jest.fn(),
  };
  const reminders = { rescheduleForTrip: jest.fn(() => Promise.resolve(0)) };

  const service = new DayPlanService(
    { findOne: () => query(trip), updateOne: jest.fn() } as never,
    { find: () => query([stay]) } as never,
    dayModel as never,
    activityModel as never,
    reminders as never,
  );

  /** What was written for each plan: "title day HH:mm-HH:mm pinned?". */
  const written = () => {
    const ops = (
      activityModel.bulkWrite.mock.calls[0] as unknown as [
        {
          updateOne: {
            filter: { _id: Types.ObjectId };
            update: { $set: Record<string, unknown> };
          };
        }[],
      ]
    )[0];
    const all = [castle, lunch, museum, market];

    return ops.map(({ updateOne: { filter, update } }) => {
      const s = update.$set;
      const title = all.find((a) => a._id.equals(filter._id))!.title;
      const dayNo = (s.tripDayId as Types.ObjectId).equals(day1._id) ? 1 : 2;
      const hhmm = (d: unknown) => (d as Date).toISOString().slice(11, 16);

      return `${title} d${dayNo} ${hhmm(s.startTime)}-${hhmm(s.endTime)} ${String(s.timeOfDay)}${s.isFlexible ? '' : ' pinned'}`;
    });
  };

  return {
    service,
    userId,
    tripId: trip._id.toString(),
    day1,
    day2,
    castle,
    lunch,
    museum,
    market,
    reminders,
    dayModel,
    written,
  };
}

describe('DayPlanService.layout', () => {
  it('moves a plan to another day and re-flows both days', async () => {
    const t = setup();

    const result = await t.service.layout(
      t.userId,
      t.tripId,
      t.day1._id.toString(),
      {
        items: [
          {
            id: t.castle._id.toString(),
            timeOfDay: TimeOfDay.MORNING,
            pinnedAt: null,
            duration: 90,
          },
          {
            id: t.museum._id.toString(),
            timeOfDay: TimeOfDay.MORNING,
            pinnedAt: null,
            duration: 60,
          },
          {
            id: t.lunch._id.toString(),
            timeOfDay: TimeOfDay.AFTERNOON,
            pinnedAt: '13:00',
            duration: 60,
          },
        ],
      },
    );

    expect(t.written()).toEqual([
      'Castle d1 09:00-10:30 morning',
      'Museum d1 10:45-11:45 morning',
      'Lunch d1 13:00-14:00 afternoon pinned',
      // Day 2 keeps its market, now first; it stays in the afternoon.
      'Market d2 15:00-16:00 afternoon',
    ]);
    expect(result.days).toEqual([t.day1._id.toString(), t.day2._id.toString()]);
    expect(t.reminders.rescheduleForTrip).toHaveBeenCalledWith(
      t.userId,
      t.tripId,
    );
  });

  it('refuses a layout that leaves out a plan on the day', async () => {
    const t = setup();

    await expect(
      t.service.layout(t.userId, t.tripId, t.day1._id.toString(), {
        items: [
          {
            id: t.castle._id.toString(),
            timeOfDay: TimeOfDay.MORNING,
            pinnedAt: null,
            duration: 60,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("refuses plans that aren't part of the trip", async () => {
    const t = setup();

    await expect(
      t.service.layout(t.userId, t.tripId, t.day1._id.toString(), {
        items: [
          {
            id: id().toString(),
            timeOfDay: TimeOfDay.MORNING,
            pinnedAt: null,
            duration: 60,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("is a 404 for a day that isn't on the trip", async () => {
    const t = setup();

    await expect(
      t.service.layout(t.userId, t.tripId, id().toString(), { items: [] }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
