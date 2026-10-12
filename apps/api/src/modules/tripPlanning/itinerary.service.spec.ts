import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ItineraryService } from './itinerary.service';

/** Chainable stand-in for a Mongoose query that resolves to `result`. */
function query(result: unknown) {
  const chain = {
    select: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(result),
  };

  return chain;
}

const oid = () => new Types.ObjectId();

function setup(data: {
  trip: unknown;
  stays?: unknown[];
  days?: unknown[];
  activities?: unknown[];
}) {
  const models = {
    trip: { findOne: jest.fn().mockReturnValue(query(data.trip)) },
    stay: { find: jest.fn().mockReturnValue(query(data.stays ?? [])) },
    day: { find: jest.fn().mockReturnValue(query(data.days ?? [])) },
    activity: { find: jest.fn().mockReturnValue(query(data.activities ?? [])) },
  };
  const service = new ItineraryService(
    models.trip as never,
    models.stay as never,
    models.day as never,
    models.activity as never,
  );

  return { service, models };
}

describe('ItineraryService', () => {
  const userId = oid().toString();

  it('nests days under stays and activities under days, preserving order', async () => {
    const tripId = oid();
    const stayId = oid();
    const [d1, d2] = [oid(), oid()];

    const { service, models } = setup({
      trip: { _id: tripId, title: 'Rome' },
      stays: [{ _id: stayId, tripId, title: 'Rome' }],
      days: [
        { _id: d1, stayId, dayNumber: 1 },
        { _id: d2, stayId, dayNumber: 2 },
      ],
      activities: [
        { _id: oid(), tripDayId: d1, title: 'a' },
        { _id: oid(), tripDayId: d2, title: 'b' },
        { _id: oid(), tripDayId: d1, title: 'c' },
      ],
    });

    const result = await service.get(userId, tripId.toString());

    expect(result.stays).toHaveLength(1);
    expect(result.stays[0].days.map((d) => d.dayNumber)).toEqual([1, 2]);
    expect(result.stays[0].days[0].activities.map((a) => a.title)).toEqual([
      'a',
      'c',
    ]);
    expect(result.stays[0].days[1].activities.map((a) => a.title)).toEqual([
      'b',
    ]);
    // One query per collection, however many days there are.
    expect(models.day.find).toHaveBeenCalledTimes(1);
    expect(models.activity.find).toHaveBeenCalledTimes(1);
  });

  it("only looks up the caller's own, non-deleted trip", async () => {
    const tripId = oid();
    const { service, models } = setup({ trip: { _id: tripId } });

    await service.get(userId, tripId.toString());

    expect(models.trip.findOne).toHaveBeenCalledWith({
      _id: tripId.toString(),
      ownerUserId: userId,
      isDeleted: false,
    });
  });

  it('returns not-found for someone elses trip without touching children', async () => {
    const { service, models } = setup({ trip: null });

    await expect(service.get(userId, oid().toString())).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(models.stay.find).not.toHaveBeenCalled();
  });

  it('returns not-found for a malformed id instead of a cast error', async () => {
    const { service, models } = setup({ trip: null });

    await expect(service.get(userId, 'nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(models.trip.findOne).not.toHaveBeenCalled();
  });

  it('skips day and activity queries for a trip with no stays', async () => {
    const tripId = oid();
    const { service, models } = setup({ trip: { _id: tripId }, stays: [] });

    const result = await service.get(userId, tripId.toString());

    expect(result.stays).toEqual([]);
    expect(models.day.find).not.toHaveBeenCalled();
    expect(models.activity.find).not.toHaveBeenCalled();
  });
});
