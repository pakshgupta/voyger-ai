import { Types } from 'mongoose';
import { NotificationActionType } from '../../models/notification/notification.enums';
import {
  ReminderStatus,
  ReminderType,
} from '../../models/reminder/reminder.enums';
import {
  REMINDER_LEASE_MS,
  REMINDER_STALE_MS,
  ReminderService,
} from './reminder.service';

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

type Doc = ReturnType<typeof reminderDoc> & { leaseUntil?: Date | null };

function claimable(doc: Doc, now: Date) {
  return (
    doc.status === ReminderStatus.SCHEDULED ||
    (doc.status === ReminderStatus.SENDING &&
      (doc.leaseUntil?.getTime() ?? 0) <= now.getTime())
  );
}

function setup(stored: Doc) {
  // claim() and finish() behave like the conditional updates they are.
  const repository = {
    findById: jest.fn(() => Promise.resolve({ ...stored })),
    claim: jest.fn((_id: string, now: Date, leaseUntil: Date) => {
      if (!claimable(stored, now)) return Promise.resolve(null);
      stored.status = ReminderStatus.SENDING;
      stored.leaseUntil = leaseUntil;
      return Promise.resolve({ ...stored });
    }),
    finish: jest.fn((_id: string, status: ReminderStatus) => {
      if (stored.status === ReminderStatus.SENDING) {
        stored.status = status;
        stored.leaseUntil = null;
      }
      return Promise.resolve();
    }),
    findDue: jest.fn((now: Date) =>
      Promise.resolve(claimable(stored, now) ? [{ _id: stored._id }] : []),
    ),
    create: jest.fn((data: Record<string, unknown>) =>
      Promise.resolve({ ...data, _id: stored._id }),
    ),
    updateById: jest.fn(),
  };
  // Like the unique index: one notification per reminder.
  const sent = new Map<string, unknown>();
  const notifications = {
    create: jest.fn((n: { reminderId: string }) => {
      if (!sent.has(n.reminderId)) sent.set(n.reminderId, n);
      return Promise.resolve(sent.get(n.reminderId));
    }),
    sent,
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
    expect(doc.status).toBe(ReminderStatus.SENT);
  });

  it('retries a delivery that crashed after the claim, once the lease ends', async () => {
    const doc: Doc = reminderDoc();
    const { service, notifications, repository } = setup(doc);
    notifications.create.mockRejectedValueOnce(new Error('process died'));

    await expect(service.deliver(doc._id.toString(), now)).rejects.toThrow();
    expect(doc.status).toBe(ReminderStatus.SENDING);

    // Still leased: nobody else may take it yet.
    await service.sweep(new Date(now.getTime() + 60_000));
    expect(notifications.sent.size).toBe(0);

    await service.sweep(new Date(now.getTime() + REMINDER_LEASE_MS + 1));
    expect(notifications.sent.size).toBe(1);
    expect(doc.status).toBe(ReminderStatus.SENT);
    expect(repository.finish).toHaveBeenLastCalledWith(
      doc._id.toString(),
      ReminderStatus.SENT,
    );
  });

  it('does not send twice when the crash came after the notification', async () => {
    const doc: Doc = reminderDoc();
    const { service, notifications, repository } = setup(doc);
    repository.finish.mockRejectedValueOnce(new Error('process died'));

    await expect(service.deliver(doc._id.toString(), now)).rejects.toThrow();
    await service.sweep(new Date(now.getTime() + REMINDER_LEASE_MS + 1));

    expect(notifications.create).toHaveBeenCalledTimes(2);
    expect(notifications.sent.size).toBe(1);
    expect(doc.status).toBe(ReminderStatus.SENT);
  });
});

describe('ReminderService.sweep', () => {
  it('keeps taking batches until the backlog is gone', async () => {
    const backlog = Array.from({ length: 120 }, () => ({
      _id: new Types.ObjectId(),
    }));
    let cursor = 0;
    const repository = {
      findDue: jest.fn((_now: Date, limit: number) => {
        const batch = backlog.slice(cursor, cursor + limit);
        cursor += batch.length;
        return Promise.resolve(batch);
      }),
    };
    const service = new ReminderService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
    );
    const deliver = jest.spyOn(service, 'deliver').mockResolvedValue(null);

    await service.sweep(now);

    expect(deliver).toHaveBeenCalledTimes(120);
    expect(repository.findDue).toHaveBeenCalledTimes(3);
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
