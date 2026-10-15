import { Types } from 'mongoose';
import { NotificationActionType } from '../../models/notification/notification.enums';
import {
  ReminderStatus,
  ReminderType,
} from '../../models/reminder/reminder.enums';
import { REMINDER_STALE_MS, ReminderService } from './reminder.service';

const now = new Date('2026-11-02T00:00:00Z');

function reminderDoc(overrides: Record<string, unknown> = {}) {
  return {
    _id: new Types.ObjectId(),
    userId: new Types.ObjectId(),
    tripId: new Types.ObjectId(),
    type: ReminderType.DAILY_BRIEF,
    event: 'Day 1 in Kyoto',
    description: 'Kiyomizu-dera at 09:30.',
    triggerAt: new Date(now.getTime() - 60_000),
    status: ReminderStatus.SCHEDULED,
    jobId: null,
    ...overrides,
  };
}

function setup(stored: ReturnType<typeof reminderDoc>) {
  // The repository's claim() succeeds once, like the atomic update it is.
  let claimed = false;

  const repository = {
    findById: jest.fn(() => Promise.resolve(stored)),
    claim: jest.fn((_id: string, status: ReminderStatus) => {
      if (claimed) return Promise.resolve(null);
      claimed = true;
      stored.status = status;
      return Promise.resolve(stored);
    }),
    findDue: jest.fn(() => Promise.resolve([{ _id: stored._id }])),
    create: jest.fn((data: Record<string, unknown>) =>
      Promise.resolve({ ...data, _id: stored._id }),
    ),
    updateById: jest.fn(),
  };
  const notifications = {
    create: jest.fn((n: unknown) => Promise.resolve(n)),
  };
  const queue = { add: jest.fn(), removeJob: jest.fn() };

  const service = new ReminderService(
    repository as never,
    queue as never,
    notifications as never,
    {} as never,
  );

  return { service, repository, notifications, queue };
}

describe('ReminderService.deliver', () => {
  it('sends a due reminder once, even when asked twice', async () => {
    const doc = reminderDoc();
    const { service, notifications } = setup(doc);
    const id = doc._id.toString();

    await Promise.all([service.deliver(id, now), service.deliver(id, now)]);
    await service.deliver(id, now);

    expect(notifications.create).toHaveBeenCalledTimes(1);
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: doc.userId.toString(),
        tripId: doc.tripId.toString(),
        title: 'Day 1 in Kyoto',
        message: 'Kiyomizu-dera at 09:30.',
        action: {
          type: NotificationActionType.TRIP,
          targetId: doc.tripId.toString(),
          label: 'Open Today',
        },
      }),
    );
    expect(doc.status).toBe(ReminderStatus.SENT);
  });

  it('does not send early', async () => {
    const doc = reminderDoc({ triggerAt: new Date(now.getTime() + 60_000) });
    const { service, notifications, repository } = setup(doc);

    await service.deliver(doc._id.toString(), now);

    expect(repository.claim).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('cancels instead of sending a reminder found too late', async () => {
    const doc = reminderDoc({
      triggerAt: new Date(now.getTime() - REMINDER_STALE_MS - 60_000),
    });
    const { service, notifications } = setup(doc);

    await service.deliver(doc._id.toString(), now);

    expect(notifications.create).not.toHaveBeenCalled();
    expect(doc.status).toBe(ReminderStatus.CANCELLED);
  });

  it('points a reflection reminder at memories', async () => {
    const doc = reminderDoc({ type: ReminderType.TRIP_REFLECTION });
    const { service, notifications } = setup(doc);

    await service.deliver(doc._id.toString(), now);

    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        action: expect.objectContaining({
          type: NotificationActionType.MEMORY,
        }),
      }),
    );
  });

  it('lets the sweep deliver what the queue missed', async () => {
    const doc = reminderDoc();
    const { service, notifications } = setup(doc);

    await service.sweep(now);

    expect(notifications.create).toHaveBeenCalledTimes(1);
  });
});

describe('ReminderService.schedule', () => {
  it('keeps the reminder when the queue is down', async () => {
    const doc = reminderDoc();
    const { service, repository, queue } = setup(doc);
    queue.add.mockRejectedValue(new Error('ECONNREFUSED'));

    const saved = await service.schedule({
      userId: doc.userId.toString(),
      type: ReminderType.CUSTOM,
      event: 'Passport',
      triggerAt: new Date(now.getTime() + 3_600_000),
    });

    expect(saved._id).toEqual(doc._id);
    // Not marked as queued, so nothing claims a job that doesn't exist.
    expect(repository.updateById).not.toHaveBeenCalled();
  });
});
