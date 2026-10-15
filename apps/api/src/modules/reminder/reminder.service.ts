import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BullMQService, QueueNames, ReminderJobs } from '../../common/queue';
import {
  NotificationActionType,
  NotificationCategory,
  NotificationPriority,
} from '../../models/notification/notification.enums';
import type { Reminder } from '../../models/reminder/reminder.model';
import {
  ReminderStatus,
  ReminderTargetType,
  ReminderType,
} from '../../models/reminder/reminder.enums';
import type { Trip } from '../../models/trip/trip.model';
import { NotificationService } from '../notification/notification.service';
import type { ReminderJobDto } from './dto/reminder-job.dto';
import { ReminderRepository } from './reminder.repository';
import { CreateReminderInput } from './schema/create-reminder.schema';
import { UpdateReminderInput } from './schema/update-reminder.schema';

/** A reminder this late is no longer useful ("good morning" at 9 pm). */
export const REMINDER_STALE_MS = 6 * 60 * 60 * 1000;

/** How often the sweep looks for due reminders the queue did not deliver. */
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
const SWEEP_BATCH = 50;

/** What a reminder needs to be scheduled; ids are already trusted. */
export interface ScheduleReminder {
  userId: string;
  tripId?: string | null;
  type: ReminderType;
  targetType?: ReminderTargetType | null;
  targetId?: string | null;
  event: string;
  description?: string | null;
  triggerAt: Date;
}

type ReminderDoc = Reminder & { _id: Types.ObjectId };

/** Where a reminder's notification should take the traveler. */
function actionFor(reminder: ReminderDoc) {
  if (!reminder.tripId) return null;

  if (reminder.type === ReminderType.TRIP_REFLECTION) {
    return {
      type: NotificationActionType.MEMORY,
      targetId: reminder.tripId.toString(),
      label: 'Reflect on your trip',
    };
  }

  return {
    type: NotificationActionType.TRIP,
    targetId: reminder.tripId.toString(),
    label: 'Open Today',
  };
}

/**
 * Reminders are stored in MongoDB, which is the source of truth. BullMQ
 * delivers them on time; a periodic sweep delivers any the queue missed
 * (Redis flushed or unreachable when the reminder was made). Both go through
 * `deliver`, which claims the reminder atomically, so it is sent at most once.
 */
@Injectable()
export class ReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReminderService.name);
  private sweepTimer?: NodeJS.Timeout;

  constructor(
    private readonly reminderRepository: ReminderRepository,
    private readonly bullMQService: BullMQService,
    private readonly notificationService: NotificationService,
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
  ) {}

  onModuleInit() {
    this.sweepTimer = setInterval(() => void this.sweep(), SWEEP_INTERVAL_MS);
    this.sweepTimer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.sweepTimer);
  }

  /** A reminder the traveler sets themselves, optionally on one of their trips. */
  async create(userId: string, payload: CreateReminderInput) {
    const { tripId, targetId, ...rest } = payload;

    if (tripId) await this.ensureTripOwner(userId, tripId);

    return this.schedule({ ...rest, userId, tripId, targetId });
  }

  /** Stores a reminder and queues its delivery. Callers own the ids. */
  async schedule(input: ScheduleReminder) {
    const reminder = await this.reminderRepository.create({
      userId: new Types.ObjectId(input.userId),
      tripId: input.tripId ? new Types.ObjectId(input.tripId) : null,
      targetId: input.targetId ? new Types.ObjectId(input.targetId) : null,
      type: input.type,
      targetType: input.targetType ?? null,
      event: input.event,
      description: input.description ?? null,
      triggerAt: input.triggerAt,
      status: ReminderStatus.SCHEDULED,
    });

    const id = reminder._id.toString();

    if (await this.enqueue(id, input.userId, reminder.triggerAt)) {
      await this.reminderRepository.updateById(id, { jobId: id });
    }

    return reminder;
  }

  /**
   * Queues delivery. A queue failure is logged, not thrown: the reminder is
   * already saved and the sweep will deliver it.
   */
  private async enqueue(id: string, userId: string, triggerAt: Date) {
    const job: ReminderJobDto = { reminderId: id, userId };

    try {
      await this.bullMQService.add(
        QueueNames.REMINDER,
        ReminderJobs.SEND_REMINDER,
        job,
        { delay: Math.max(triggerAt.getTime() - Date.now(), 0), jobId: id },
      );
      return true;
    } catch (error) {
      this.logger.warn(
        `Reminder ${id} not queued; the sweep will deliver it: ${String(error)}`,
      );
      return false;
    }
  }

  private async dequeue(jobId: string | null | undefined) {
    if (!jobId) return;

    try {
      await this.bullMQService.removeJob(QueueNames.REMINDER, jobId);
    } catch (error) {
      // Harmless: delivery re-checks the reminder's status.
      this.logger.warn(`Reminder job ${jobId} not removed: ${String(error)}`);
    }
  }

  /**
   * Sends a due reminder as a notification, once. Reminders found too late
   * to be useful are cancelled instead of sent.
   */
  async deliver(reminderId: string, now = new Date()) {
    if (!Types.ObjectId.isValid(reminderId)) return null;

    const current = await this.reminderRepository.findById(reminderId);

    if (!current || current.status !== ReminderStatus.SCHEDULED) return null;
    if (current.triggerAt.getTime() > now.getTime()) return null;

    const stale =
      now.getTime() - current.triggerAt.getTime() > REMINDER_STALE_MS;

    const reminder = await this.reminderRepository.claim(
      reminderId,
      stale ? ReminderStatus.CANCELLED : ReminderStatus.SENT,
    );

    if (!reminder || stale) return null;

    return this.notificationService.create({
      userId: reminder.userId.toString(),
      tripId: reminder.tripId?.toString(),
      reminderId,
      category: NotificationCategory.REMINDER,
      priority: NotificationPriority.MEDIUM,
      title: reminder.event,
      message: reminder.description ?? reminder.event,
      action: actionFor(reminder) ?? undefined,
    });
  }

  /** Delivers due reminders the queue did not. Safe to run anywhere, any time. */
  async sweep(now = new Date()) {
    try {
      const due = await this.reminderRepository.findDue(now, SWEEP_BATCH);

      for (const { _id } of due) {
        await this.deliver(_id.toString(), now);
      }
    } catch (error) {
      this.logger.error(`Reminder sweep failed: ${String(error)}`);
    }
  }

  async findAll(userId: string) {
    return this.reminderRepository.findAllByUser(userId);
  }

  async findUpcoming(userId: string) {
    return this.reminderRepository.findUpcoming(userId);
  }

  async findById(userId: string, id: string) {
    const reminder = Types.ObjectId.isValid(id)
      ? await this.reminderRepository.findByIdAndUser(id, userId)
      : null;

    if (!reminder) {
      throw new NotFoundException('Reminder not found');
    }

    return reminder;
  }

  async update(userId: string, id: string, payload: UpdateReminderInput) {
    const reminder = await this.findById(userId, id);

    const updated = await this.reminderRepository.updateById(id, payload);

    // Delivery reads the reminder when it fires, so only a new time needs
    // a new job.
    if (payload.triggerAt && reminder.status === ReminderStatus.SCHEDULED) {
      await this.dequeue(reminder.jobId);
      const queued = await this.enqueue(id, userId, payload.triggerAt);
      await this.reminderRepository.updateById(id, {
        jobId: queued ? id : null,
      });
    }

    return updated;
  }

  async complete(userId: string, id: string) {
    const reminder = await this.findById(userId, id);
    await this.dequeue(reminder.jobId);

    return this.reminderRepository.updateById(id, {
      status: ReminderStatus.COMPLETED,
      completedAt: new Date(),
    });
  }

  async cancel(userId: string, id: string) {
    const reminder = await this.findById(userId, id);
    await this.dequeue(reminder.jobId);

    return this.reminderRepository.updateById(id, {
      status: ReminderStatus.CANCELLED,
    });
  }

  async delete(userId: string, id: string) {
    const reminder = await this.findById(userId, id);
    await this.dequeue(reminder.jobId);

    return this.reminderRepository.softDeleteById(id);
  }

  /** A trip's reminders, for the traveler who owns it. */
  async findForTrip(userId: string, tripId: string) {
    await this.ensureTripOwner(userId, tripId);
    return this.reminderRepository.findByTrip(tripId);
  }

  /** Whether the trip has reminders of any of these types (any status). */
  async hasAnyForTrip(tripId: string, types: ReminderType[]) {
    return Boolean(await this.reminderRepository.hasAnyForTrip(tripId, types));
  }

  /**
   * Cancels a trip's pending reminders: all of them (the trip was deleted or
   * called off), or only the given types.
   */
  async cancelForTrip(tripId: string, types?: ReminderType[]) {
    const reminders = await this.reminderRepository.findByTrip(tripId);

    for (const reminder of reminders) {
      if (reminder.status !== ReminderStatus.SCHEDULED) continue;
      if (types && !types.includes(reminder.type)) continue;

      await this.dequeue(reminder.jobId);
      await this.reminderRepository.updateById(reminder._id.toString(), {
        status: ReminderStatus.CANCELLED,
      });
    }
  }

  private async ensureTripOwner(userId: string, tripId: string) {
    const owned =
      Types.ObjectId.isValid(tripId) &&
      (await this.tripModel.exists({
        _id: tripId,
        ownerUserId: userId,
        isDeleted: false,
      }));

    if (!owned) throw new NotFoundException('Trip not found');
  }
}
