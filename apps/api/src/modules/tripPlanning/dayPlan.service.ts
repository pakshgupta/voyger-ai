import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'node:crypto';
import { Types, type AnyBulkWriteOperation, type Model } from 'mongoose';
import { storedWallClock } from '../../common/utils/zoned-time';
import {
  ActivitySource,
  ActivityStatus,
  TimeOfDay,
} from '../../models/activity/activity.enums';
import type { Activity } from '../../models/activity/activity.model';
import type { TripDay } from '../../models/day/tripDay.model';
import type { TripStay } from '../../models/stay/tripStay.model';
import type { Trip } from '../../models/trip/trip.model';
import type { TripPlanContext } from '../../models/trip/tripPlanContext.model';
import type { RethinkProposalDoc } from '../../models/planner/rethinkProposal.model';
import { RethinkDayAgent } from '../ai/agents/rethink/rethink.agent';
import type { RethinkOutput } from '../ai/agents/rethink/rethink.schema';
import { TripRemindersService } from '../reminder/trip-reminders.service';
import {
  reflowDay,
  releaseReordered,
  SLOT_ORDER,
  slotOf,
  type LayoutItem,
  type PlacedItem,
} from './day-layout';
import type { TripOptions } from './options/trip-options.types';
import { describeWeatherCode, tripWeather } from './options/trip-weather';
import {
  toMinutes,
  type AddActivityInput,
  type DayLayoutInput,
  type RethinkDayInput,
  type ShiftDayInput,
} from './schema/day-plan.schema';
import { classify, UNRESOLVED_PLACE_ID } from './tripPlan.factory';

type Plain<T> = T & { _id: Types.ObjectId };

const MINUTE_MS = 60_000;

/** How long a proposal can be accepted for. */
const PROPOSAL_TTL_MS = 30 * 60_000;
const MAX_ADDITIONS = 2;

/** What Voyager proposed for the rest of a day, as the traveler sees it. */
export interface RethinkProposal {
  id: string;
  summary: string;
  changes: {
    id: string;
    title: string;
    action: 'keep' | 'skip' | 'shorten';
    duration: number | null;
    why: string;
  }[];
  additions: {
    title: string;
    description: string;
    timeOfDay: TimeOfDay;
    duration: number;
    why: string;
  }[];
}

interface StoredProposal {
  userId: string;
  tripId: string;
  dayId: string;
  now: number;
  proposal: RethinkProposal;
}

const clampDuration = (minutes: number) =>
  Math.min(720, Math.max(15, Math.round(minutes / 5) * 5));

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Skipped and cancelled plans stay on the day but take no time. */
const INACTIVE = new Set<string>([
  ActivityStatus.SKIPPED,
  ActivityStatus.CANCELLED,
]);

/** A stored plan as a layout item, keeping its current settings. */
function asItem(activity: Plain<Activity>): LayoutItem {
  const start = storedWallClock(activity.startTime).minutes;

  return {
    id: activity._id.toString(),
    timeOfDay: (activity.timeOfDay as TimeOfDay | null) ?? slotOf(start),
    pinnedAt: activity.isFlexible ? null : start,
    duration: activity.estimatedDuration || 60,
    anchor: start,
    active: !INACTIVE.has(activity.status),
    start,
  };
}

/**
 * Changes to a saved trip's days: reorder, move between parts of the day or
 * between days, pin or unpin times, change durations, add plans. Times are
 * worked out by `reflowDay`; the traveler decides the order and the pins.
 */
@Injectable()
export class DayPlanService {
  constructor(
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
    private readonly tripReminders: TripRemindersService,
    private readonly rethinkAgent?: RethinkDayAgent,
    @InjectModel('TripPlanContext')
    private readonly contextModel?: Model<TripPlanContext>,
    @InjectModel('RethinkProposal')
    private readonly proposalModel?: Model<RethinkProposalDoc>,
  ) {}

  /** The owner's trip with its days and plans, or a 404. */
  private async tripGraph(userId: string, tripId: string) {
    const trip = Types.ObjectId.isValid(tripId)
      ? await this.tripModel
          .findOne({ _id: tripId, ownerUserId: userId, isDeleted: false })
          .select('_id')
          .lean<Plain<Trip>>()
      : null;

    if (!trip) throw new NotFoundException('Trip not found');

    const stays = await this.stayModel
      .find({ tripId: trip._id, isDeleted: false })
      .select('_id')
      .lean<Plain<TripStay>[]>();

    const days = await this.dayModel
      .find({ stayId: { $in: stays.map((s) => s._id) }, isDeleted: false })
      .select('date dayNumber totalActivities')
      .lean<Plain<TripDay>[]>();

    const activities = await this.activityModel
      .find({ tripDayId: { $in: days.map((d) => d._id) }, isDeleted: false })
      .sort({ sortOrder: 1 })
      .lean<Plain<Activity>[]>();

    return { trip, days, activities };
  }

  private dayOf(days: Plain<TripDay>[], dayId: string) {
    const day = days.find((d) => d._id.toString() === dayId);
    if (!day) throw new NotFoundException('Day not found');
    return day;
  }

  /** Update operations that write a laid-out day back. */
  private writes(
    day: Plain<TripDay>,
    items: LayoutItem[],
    placed: PlacedItem[],
  ): AnyBulkWriteOperation<Activity>[] {
    const midnight = day.date.getTime();

    return placed.map((p, index) => {
      const item = items[index];

      return {
        updateOne: {
          filter: { _id: new Types.ObjectId(p.id) },
          update: {
            $set: {
              tripDayId: day._id,
              sortOrder: index + 1,
              timeOfDay: p.timeOfDay,
              isFlexible: item.pinnedAt === null,
              estimatedDuration: item.duration,
              startTime: new Date(midnight + p.start * MINUTE_MS),
              endTime: new Date(midnight + p.end * MINUTE_MS),
            },
          },
        },
      };
    });
  }

  /** Saves a day's new order and settings, and re-flows any day a plan left. */
  async layout(
    userId: string,
    tripId: string,
    dayId: string,
    input: DayLayoutInput,
  ) {
    const { days, activities } = await this.tripGraph(userId, tripId);
    const day = this.dayOf(days, dayId);
    const byId = new Map(activities.map((a) => [a._id.toString(), a]));

    const ids = input.items.map((i) => i.id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('A plan is listed twice');
    }

    const unknown = ids.filter((id) => !byId.has(id));
    if (unknown.length) {
      throw new BadRequestException('Some plans are not part of this trip');
    }

    // Leaving a plan out would quietly drop it; removing is its own action.
    const missing = activities.filter(
      (a) => a.tripDayId.equals(day._id) && !ids.includes(a._id.toString()),
    );
    if (missing.length) {
      throw new BadRequestException('Every plan on the day must be listed');
    }

    const before = activities
      .filter((a) => a.tripDayId.equals(day._id))
      .map(asItem);

    const items = releaseReordered(
      before,
      input.items.map((i): LayoutItem => {
        const current = asItem(byId.get(i.id)!);

        return {
          ...current,
          timeOfDay: i.timeOfDay,
          pinnedAt: i.pinnedAt === null ? null : toMinutes(i.pinnedAt),
          duration: i.duration,
        };
      }),
    );

    const placed = reflowDay(
      items,
      input.notBefore ? toMinutes(input.notBefore) : 0,
    );
    const ops = this.writes(day, items, placed);

    // Days that gave up a plan close the gap.
    const sources = new Set(
      input.items
        .map((i) => byId.get(i.id)!.tripDayId.toString())
        .filter((id) => id !== dayId),
    );

    const counts = new Map<string, number>([[dayId, items.length]]);

    for (const sourceId of sources) {
      const source = this.dayOf(days, sourceId);
      const left = activities
        .filter(
          (a) =>
            a.tripDayId.equals(source._id) && !ids.includes(a._id.toString()),
        )
        .map(asItem);

      ops.push(...this.writes(source, left, reflowDay(left)));
      counts.set(sourceId, left.length);
    }

    if (ops.length) await this.activityModel.bulkWrite(ops);

    await this.dayModel.bulkWrite(
      [...counts].map(([id, total]) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(id) },
          update: { $set: { totalActivities: total } },
        },
      })),
    );

    await this.afterChange(userId, tripId);

    return {
      days: [dayId, ...sources],
      clashes: placed
        .filter((p) => p.clashesWith)
        .map((p) => ({ id: p.id, with: p.clashesWith })),
    };
  }

  /** Adds the traveler's own plan to a day, in its part of the day. */
  async add(
    userId: string,
    tripId: string,
    dayId: string,
    input: AddActivityInput,
  ) {
    const { days, activities } = await this.tripGraph(userId, tripId);
    const day = this.dayOf(days, dayId);
    const onDay = activities.filter((a) => a.tripDayId.equals(day._id));

    const pinnedAt =
      input.pinnedAt === null || input.pinnedAt === undefined
        ? null
        : toMinutes(input.pinnedAt);
    const timeOfDay = pinnedAt === null ? input.timeOfDay : slotOf(pinnedAt);
    const { category, type } = classify(
      `${input.title} ${input.description ?? ''}`,
    );
    const currency =
      activities.find((a) => a.estimatedCost?.currency)?.estimatedCost
        .currency ?? 'USD';

    const created = await this.activityModel.create({
      tripDayId: day._id,
      googlePlaceId: UNRESOLVED_PLACE_ID,
      title: input.title,
      description: input.description ?? null,
      category: input.category ?? category,
      type,
      source: ActivitySource.USER,
      status: ActivityStatus.PLANNED,
      startTime: day.date,
      endTime: day.date,
      estimatedDuration: input.duration,
      estimatedCost: { amount: input.estimatedCost ?? 0, currency },
      isFlexible: pinnedAt === null,
      timeOfDay,
      isCompleted: false,
      sortOrder: onDay.length + 1,
    });

    // It goes after the plans in its part of the day or earlier ones.
    const items = onDay.map(asItem);
    const slot = SLOT_ORDER.indexOf(timeOfDay);
    const after = items.reduce(
      (last, item, index) =>
        SLOT_ORDER.indexOf(item.timeOfDay) <= slot ? index : last,
      -1,
    );
    const item: LayoutItem = {
      id: created._id.toString(),
      timeOfDay,
      pinnedAt,
      duration: input.duration,
      anchor: null,
      active: true,
      start: pinnedAt ?? 0,
    };
    const before = [...items];
    items.splice(after + 1, 0, item);
    const laidOut = releaseReordered(before, items);

    await this.activityModel.bulkWrite(
      this.writes(day, laidOut, reflowDay(laidOut)),
    );
    await this.dayModel.updateOne(
      { _id: day._id },
      { $set: { totalActivities: items.length } },
    );
    await this.tripModel.updateOne(
      { _id: tripId },
      { $inc: { totalActivities: 1 } },
    );

    await this.afterChange(userId, tripId);

    return { _id: created._id.toString() };
  }

  /**
   * Running behind: the loose plans of today that have not started move
   * later by `by` minutes. Pinned plans stay; anything they now overlap is
   * flagged.
   */
  async shift(
    userId: string,
    tripId: string,
    dayId: string,
    input: ShiftDayInput,
  ) {
    const { days, activities } = await this.tripGraph(userId, tripId);
    const day = this.dayOf(days, dayId);
    const now = toMinutes(input.now);

    const items = activities
      .filter((a) => a.tripDayId.equals(day._id))
      .map((a): LayoutItem => {
        const item = asItem(a);
        // Under way or done: it keeps its time.
        if (item.start < now || a.isCompleted)
          return { ...item, active: false };

        return item.pinnedAt === null
          ? { ...item, anchor: item.start + input.by }
          : item;
      });

    const placed = reflowDay(items);
    await this.activityModel.bulkWrite(this.writes(day, items, placed));
    await this.afterChange(userId, tripId);

    return {
      clashes: placed
        .filter((p) => p.clashesWith)
        .map((p) => ({ id: p.id, with: p.clashesWith })),
    };
  }

  /** Asks Voyager to reshape the rest of today. Nothing changes yet. */
  async rethink(
    userId: string,
    tripId: string,
    dayId: string,
    input: RethinkDayInput,
  ): Promise<RethinkProposal> {
    if (!this.rethinkAgent || !this.contextModel) {
      throw new BadRequestException('Rethinking is not available');
    }

    const { trip, days, activities } = await this.tripGraph(userId, tripId);
    const day = this.dayOf(days, dayId);
    const now = toMinutes(input.now);

    const remaining = activities.filter((a) => {
      const item = asItem(a);
      return (
        a.tripDayId.equals(day._id) &&
        item.active &&
        !a.isCompleted &&
        item.start + item.duration > now
      );
    });

    const [stay, context] = await Promise.all([
      this.stayModel
        .findOne({ tripId: trip._id, isDeleted: false })
        .sort({ sortOrder: 1 })
        .select('title')
        .lean<Plain<TripStay>>(),
      this.contextModel
        .findOne({ tripId: trip._id, isDeleted: false })
        .select('options')
        .lean<{ options: TripOptions | null }>(),
    ]);
    const destination = stay?.title ?? 'the destination';
    const date = day.date.toISOString().slice(0, 10);

    const weather = await tripWeather(destination, date, date)
      .then((w) => w.items.find((d) => d.date === date))
      .catch(() => undefined);

    const planned = activities.map((a) => a.title.toLowerCase());
    const unplanned = (name: string) =>
      !planned.some((title) => title.includes(name.toLowerCase()));
    const ideas = [
      ...(context?.options?.places.items ?? [])
        .filter((p) => unplanned(p.name))
        .map((p) => p.name),
      ...(context?.options?.restaurants.items ?? [])
        .filter((r) => unplanned(r.name))
        .map((r) => `${r.name} (food)`),
    ].slice(0, 25);

    const output: RethinkOutput = await this.rethinkAgent.propose(userId, {
      destination,
      now: input.now,
      reason: input.reason,
      weather: weather
        ? `${describeWeatherCode(weather.code)}, ${weather.tempMin}-${weather.tempMax}C`
        : null,
      remaining: remaining.map((a) => {
        const item = asItem(a);
        return {
          id: a._id.toString(),
          title: a.title,
          time: clock(item.start),
          pinned: item.pinnedAt !== null,
          duration: item.duration,
        };
      }),
      ideas,
    });

    // Trust nothing the model returns that we did not give it: every
    // remaining plan is listed once, pinned ones always stay.
    const proposal: RethinkProposal = {
      id: randomUUID(),
      summary: output.summary,
      changes: remaining.map((a) => {
        const suggestion = output.changes.find(
          (c) => c.id === a._id.toString(),
        );
        const pinned = !a.isFlexible;
        const action = pinned ? 'keep' : (suggestion?.action ?? 'keep');

        return {
          id: a._id.toString(),
          title: a.title,
          action,
          duration:
            action === 'shorten' && suggestion?.duration
              ? clampDuration(suggestion.duration)
              : null,
          why: pinned ? 'Pinned, so it stays.' : (suggestion?.why ?? ''),
        };
      }),
      additions: output.additions.slice(0, MAX_ADDITIONS).map((a) => ({
        title: a.title.slice(0, 120),
        description: a.description.slice(0, 1000),
        timeOfDay: a.timeOfDay as TimeOfDay,
        duration: clampDuration(a.duration),
        why: a.why,
      })),
    };

    // Kept in MongoDB, so the answer can land on any API instance.
    await this.proposals().create({
      _id: proposal.id,
      userId,
      tripId,
      dayId,
      now,
      proposal,
      expiresAt: new Date(Date.now() + PROPOSAL_TTL_MS),
    });

    return proposal;
  }

  /** Applies a proposal the traveler accepted. */
  async acceptRethink(
    userId: string,
    tripId: string,
    dayId: string,
    proposalId: string,
  ) {
    // Taken and deleted in one step: a double tap, or two instances, can't
    // apply the same proposal twice. The TTL index removes expired ones
    // lazily, so the expiry is checked here as well.
    const stored = await this.proposals()
      .findOneAndDelete({
        _id: proposalId,
        userId,
        tripId,
        dayId,
        expiresAt: { $gt: new Date() },
      })
      .lean<StoredProposal>()
      .exec();

    if (!stored) {
      throw new NotFoundException(
        'That suggestion has expired. Ask Voyager again.',
      );
    }

    const { days, activities } = await this.tripGraph(userId, tripId);
    const day = this.dayOf(days, dayId);
    const { proposal, now } = stored;
    const onDay = activities.filter((a) => a.tripDayId.equals(day._id));
    const changes = new Map(proposal.changes.map((c) => [c.id, c]));

    const skipOps: AnyBulkWriteOperation<Activity>[] = onDay
      .filter((a) => changes.get(a._id.toString())?.action === 'skip')
      .map((a) => ({
        updateOne: {
          filter: { _id: a._id },
          update: { $set: { status: ActivityStatus.SKIPPED } },
        },
      }));
    if (skipOps.length) await this.activityModel.bulkWrite(skipOps);

    const currency =
      activities.find((a) => a.estimatedCost?.currency)?.estimatedCost
        .currency ?? 'USD';
    const created = await Promise.all(
      proposal.additions.map((a, index) => {
        const { category, type } = classify(`${a.title} ${a.description}`);

        return this.activityModel.create({
          tripDayId: day._id,
          googlePlaceId: UNRESOLVED_PLACE_ID,
          title: a.title,
          description: a.description,
          category,
          type,
          source: ActivitySource.AI,
          status: ActivityStatus.PLANNED,
          startTime: day.date,
          endTime: day.date,
          estimatedDuration: a.duration,
          estimatedCost: { amount: 0, currency },
          isFlexible: true,
          timeOfDay: a.timeOfDay,
          isCompleted: false,
          sortOrder: onDay.length + index + 1,
        });
      }),
    );

    const existing = onDay.map((a): LayoutItem => {
      const item = asItem(a);
      const change = changes.get(item.id);
      const over = item.start + item.duration <= now || a.isCompleted;

      return {
        ...item,
        active: item.active && !over && change?.action !== 'skip',
        duration:
          change?.action === 'shorten' && change.duration
            ? change.duration
            : item.duration,
      };
    });
    const added = created.map((doc, index): LayoutItem => ({
      id: doc._id.toString(),
      timeOfDay: proposal.additions[index].timeOfDay,
      pinnedAt: null,
      duration: proposal.additions[index].duration,
      anchor: null,
      active: true,
      start: 0,
    }));

    // Parts of the day stay in order; new plans join the end of theirs.
    const items = [...existing, ...added]
      .map((item, index) => ({ item, index }))
      .sort(
        (a, b) =>
          SLOT_ORDER.indexOf(a.item.timeOfDay) -
            SLOT_ORDER.indexOf(b.item.timeOfDay) || a.index - b.index,
      )
      .map(({ item }) => item);
    const placed = reflowDay(items, now);

    await this.activityModel.bulkWrite(this.writes(day, items, placed));
    await this.dayModel.updateOne(
      { _id: day._id },
      { $set: { totalActivities: items.length } },
    );
    if (created.length) {
      await this.tripModel.updateOne(
        { _id: tripId },
        { $inc: { totalActivities: created.length } },
      );
    }

    await this.afterChange(userId, tripId);

    return { skipped: skipOps.length, added: created.length };
  }

  private proposals() {
    if (!this.proposalModel) {
      throw new Error('Rethink proposals need the RethinkProposal model.');
    }
    return this.proposalModel;
  }

  /** Morning briefs list the day's plans, so they're rebuilt after edits. */
  private async afterChange(userId: string, tripId: string) {
    await this.tripReminders.rescheduleForTrip(userId, tripId);
  }
}
