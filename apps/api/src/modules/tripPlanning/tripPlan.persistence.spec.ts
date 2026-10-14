import { Types } from 'mongoose';
import type { TripPlanDocuments } from './tripPlan.types';
import {
  isTransactionUnsupportedError,
  TripPlanPersistence,
} from './tripPlan.persistence';

function makeModel() {
  return {
    insertMany: jest.fn().mockResolvedValue([]),
    deleteMany: jest.fn().mockResolvedValue({}),
  };
}

function makePlan(): TripPlanDocuments {
  const id = () => ({ _id: new Types.ObjectId() });
  return {
    trip: id(),
    stays: [id()],
    days: [id(), id()],
    activities: [id()],
    context: { ...id(), tripId: new Types.ObjectId() },
  };
}

function setup(transaction: jest.Mock) {
  const models = {
    trip: makeModel(),
    stay: makeModel(),
    day: makeModel(),
    activity: makeModel(),
    context: makeModel(),
  };
  const persistence = new TripPlanPersistence(
    { transaction } as never,
    models.trip as never,
    models.stay as never,
    models.day as never,
    models.activity as never,
    models.context as never,
  );
  return { persistence, models };
}

const standaloneError = () =>
  Object.assign(
    new Error(
      'Transaction numbers are only allowed on a replica set member or mongos',
    ),
    { code: 20, codeName: 'IllegalOperation' },
  );

describe('TripPlanPersistence', () => {
  it('writes inside a transaction when supported', async () => {
    const session = {};
    const transaction = jest.fn((fn: (s: unknown) => unknown) => fn(session));
    const { persistence, models } = setup(transaction);

    await persistence.save(makePlan());

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(models.trip.insertMany).toHaveBeenCalledWith(expect.any(Array), {
      session,
    });
    expect(models.activity.deleteMany).not.toHaveBeenCalled();
  });

  it('inserts the trip last so it is never visible half-saved', async () => {
    const order: string[] = [];
    const transaction = jest.fn((fn: (s: unknown) => unknown) => fn(undefined));
    const { persistence, models } = setup(transaction);
    for (const [name, model] of Object.entries(models)) {
      model.insertMany.mockImplementation(() => {
        order.push(name);
        return Promise.resolve([]);
      });
    }

    await persistence.save(makePlan());

    expect(order).toEqual(['activity', 'day', 'stay', 'context', 'trip']);
  });

  it('falls back to non-transactional writes on standalone MongoDB', async () => {
    const { persistence, models } = setup(
      jest.fn().mockRejectedValue(standaloneError()),
    );

    await persistence.save(makePlan());

    expect(models.trip.insertMany).toHaveBeenCalledWith(expect.any(Array), {
      session: undefined,
    });
    expect(models.trip.deleteMany).not.toHaveBeenCalled();
  });

  it('cleans up everything and rethrows when a fallback write fails', async () => {
    const { persistence, models } = setup(
      jest.fn().mockRejectedValue(standaloneError()),
    );
    models.stay.insertMany.mockRejectedValue(new Error('disk full'));
    const plan = makePlan();

    await expect(persistence.save(plan)).rejects.toThrow('disk full');

    for (const model of Object.values(models)) {
      expect(model.deleteMany).toHaveBeenCalledTimes(1);
    }
    expect(models.day.deleteMany).toHaveBeenCalledWith({
      _id: { $in: plan.days.map((d) => d._id) },
    });
  });

  it('does not fall back on genuine transaction failures', async () => {
    const { persistence, models } = setup(
      jest.fn().mockRejectedValue(new Error('duplicate key')),
    );

    await expect(persistence.save(makePlan())).rejects.toThrow('duplicate key');
    expect(models.trip.insertMany).not.toHaveBeenCalled();
  });
});

describe('isTransactionUnsupportedError', () => {
  it('recognises standalone-server errors only', () => {
    expect(isTransactionUnsupportedError(standaloneError())).toBe(true);
    expect(isTransactionUnsupportedError(new Error('boom'))).toBe(false);
    expect(isTransactionUnsupportedError('nope')).toBe(false);
  });
});
