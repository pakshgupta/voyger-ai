import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ActivityStatus } from '../../models/activity/activity.enums';
import type { RethinkOutput } from '../ai/agents/rethink/rethink.schema';
import { DayPlanService } from './dayPlan.service';

jest.mock('./options/trip-weather', () => ({
  tripWeather: () => Promise.reject(new Error('offline in tests')),
  describeWeatherCode: () => 'clear',
}));

const id = () => new Types.ObjectId();

function query<T>(result: T) {
  const chain = {
    select: () => chain,
    sort: () => chain,
    lean: () => Promise.resolve(result),
  };
  return chain;
}

const at = (hhmm: string) => new Date(`2026-11-02T${hhmm}:00Z`);

/** Stands in for the rethink_proposals collection. */
function proposalStore() {
  const docs = new Map<string, Record<string, unknown>>();

  return {
    docs,
    create: jest.fn((doc: Record<string, unknown>) => {
      docs.set(doc._id as string, doc);
      return Promise.resolve(doc);
    }),
    // Matches every filter field; `expiresAt: { $gt }` included.
    findOneAndDelete: jest.fn((filter: Record<string, unknown>) => {
      const doc = docs.get(filter._id as string);
      const matches =
        doc &&
        Object.entries(filter).every(([key, value]) =>
          key === 'expiresAt'
            ? (doc.expiresAt as Date) > (value as { $gt: Date }).$gt
            : doc[key] === value,
        );
      if (matches) docs.delete(filter._id as string);
      const result = matches ? doc : null;
      return { lean: () => ({ exec: () => Promise.resolve(result) }) };
    }),
  };
}

type Op = {
  updateOne: {
    filter: { _id: Types.ObjectId };
    update: { $set: Record<string, unknown> };
  };
};

function setup(output: Partial<RethinkOutput> = {}) {
  const userId = id().toString();
  const trip = { _id: id() };
  const day = { _id: id(), date: at('00:00'), dayNumber: 1 };

  const plan = (title: string, start: string, extra = {}) => ({
    _id: id(),
    tripDayId: day._id,
    title,
    startTime: at(start),
    estimatedDuration: 60,
    isFlexible: true,
    timeOfDay: null,
    status: ActivityStatus.PLANNED,
    isCompleted: false,
    estimatedCost: { amount: 0, currency: 'EUR' },
    ...extra,
  });

  const breakfast = plan('Breakfast', '09:00', { isCompleted: true });
  const museum = plan('Museum', '11:00');
  const tour = plan('Boat tour', '14:00', { isFlexible: false });
  const market = plan('Market', '16:00');

  const activityModel = {
    find: jest.fn(() => query([breakfast, museum, tour, market])),
    bulkWrite: jest.fn((ops: Op[]) => Promise.resolve(ops)),
    create: jest.fn((doc: Record<string, unknown>) =>
      Promise.resolve({ ...doc, _id: id() }),
    ),
  };
  const agent = {
    propose: jest.fn(() =>
      Promise.resolve({
        summary: 'A gentler afternoon.',
        changes: [
          {
            id: museum._id.toString(),
            action: 'shorten',
            duration: 33,
            why: 'Less walking',
          },
          // The tour is pinned: this must be ignored.
          {
            id: tour._id.toString(),
            action: 'skip',
            duration: null,
            why: 'Tired',
          },
          {
            id: market._id.toString(),
            action: 'skip',
            duration: null,
            why: 'Rest',
          },
          // Not a plan we gave it.
          { id: id().toString(), action: 'skip', duration: null, why: '?' },
        ],
        additions: [
          {
            title: 'Cafe A',
            description: 'Coffee',
            timeOfDay: 'afternoon',
            duration: 45,
            why: 'Rest',
          },
          {
            title: 'Cafe B',
            description: '',
            timeOfDay: 'evening',
            duration: 30,
            why: '',
          },
          {
            title: 'Cafe C',
            description: '',
            timeOfDay: 'evening',
            duration: 30,
            why: '',
          },
        ],
        ...output,
      }),
    ),
  };

  const proposals = proposalStore();
  const service = new DayPlanService(
    { findOne: () => query(trip), updateOne: jest.fn() } as never,
    {
      find: () => query([{ _id: id() }]),
      findOne: () => query({ title: 'Kyoto, Japan' }),
    } as never,
    {
      find: () => query([day]),
      bulkWrite: jest.fn(),
      updateOne: jest.fn(),
    } as never,
    activityModel as never,
    { rescheduleForTrip: jest.fn(() => Promise.resolve(0)) } as never,
    agent as never,
    { findOne: () => query({ options: null }) } as never,
    proposals as never,
  );

  return {
    service,
    proposals,
    userId,
    tripId: trip._id.toString(),
    dayId: day._id.toString(),
    plans: { breakfast, museum, tour, market },
    activityModel,
    agent,
  };
}

describe('DayPlanService.rethink', () => {
  it('only proposes changes to remaining plans and never to pinned ones', async () => {
    const t = setup();

    const proposal = await t.service.rethink(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      reason: 'tired',
    });

    // Breakfast is done, so it isn't offered; the stray id is dropped.
    expect(
      proposal.changes.map((c) => [c.title, c.action, c.duration]),
    ).toEqual([
      ['Museum', 'shorten', 35],
      ['Boat tour', 'keep', null],
      ['Market', 'skip', null],
    ]);
    expect(proposal.additions.map((a) => a.title)).toEqual([
      'Cafe A',
      'Cafe B',
    ]);
    expect(t.agent.propose).toHaveBeenCalledWith(
      t.userId,
      expect.objectContaining({ destination: 'Kyoto, Japan', now: '10:30' }),
    );
  });
});

describe('DayPlanService.acceptRethink', () => {
  it('skips, shortens and adds as proposed, flowing from now', async () => {
    const t = setup();
    const proposal = await t.service.rethink(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      reason: 'tired',
    });

    const result = await t.service.acceptRethink(
      t.userId,
      t.tripId,
      t.dayId,
      proposal.id,
    );

    expect(result).toEqual({ skipped: 1, added: 2 });

    const [skips, layout] = t.activityModel.bulkWrite.mock.calls.map(
      (call) => call[0],
    );
    expect(skips.map((op) => op.updateOne.update.$set.status)).toEqual([
      ActivityStatus.SKIPPED,
    ]);

    const times = layout.map((op) => {
      const s = op.updateOne.update.$set;
      const hhmm = (d: unknown) => (d as Date).toISOString().slice(11, 16);
      return `${hhmm(s.startTime)}+${String(s.estimatedDuration)}`;
    });
    // Breakfast (done) keeps 09:00; museum shortened, still at 11:00; tour
    // pinned 14:00; market skipped keeps its slot; Cafe A after the tour;
    // Cafe B from 18:00.
    expect(times).toEqual([
      '09:00+60',
      '11:00+35',
      '14:00+60',
      '16:00+60',
      '15:15+45',
      '18:00+30',
    ]);
  });

  it('refuses an unknown or already used proposal', async () => {
    const t = setup();
    const proposal = await t.service.rethink(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      reason: 'rain',
    });
    await t.service.acceptRethink(t.userId, t.tripId, t.dayId, proposal.id);

    await expect(
      t.service.acceptRethink(t.userId, t.tripId, t.dayId, proposal.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses an expired proposal', async () => {
    const t = setup();
    const proposal = await t.service.rethink(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      reason: 'rain',
    });
    t.proposals.docs.get(proposal.id)!.expiresAt = new Date(Date.now() - 1);

    await expect(
      t.service.acceptRethink(t.userId, t.tripId, t.dayId, proposal.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('keeps the proposal where any API instance can accept it', async () => {
    const t = setup();
    const proposal = await t.service.rethink(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      reason: 'rain',
    });

    expect(t.proposals.create).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: proposal.id,
        userId: t.userId,
        tripId: t.tripId,
        dayId: t.dayId,
      }),
    );
  });

  it("refuses someone else's proposal", async () => {
    const t = setup();
    const proposal = await t.service.rethink(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      reason: 'rain',
    });

    await expect(
      t.service.acceptRethink(id().toString(), t.tripId, t.dayId, proposal.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('DayPlanService.shift', () => {
  it('moves unstarted loose plans later and leaves the rest', async () => {
    const t = setup();

    await t.service.shift(t.userId, t.tripId, t.dayId, {
      now: '10:30',
      by: 30,
    });

    const [ops] = t.activityModel.bulkWrite.mock.calls.map((c) => c[0]);
    const starts = ops.map((op) =>
      (op.updateOne.update.$set.startTime as Date).toISOString().slice(11, 16),
    );

    // Breakfast done; museum +30; tour pinned; market +30.
    expect(starts).toEqual(['09:00', '11:30', '14:00', '16:30']);
  });
});
