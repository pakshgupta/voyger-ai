import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { PlannerRun } from 'src/models/planner/plannerRun.model';
import { PLANNER_RUN_TTL_SECONDS } from './planner-checkpointer';

export const PLANNER_RUNS = Symbol('PLANNER_RUNS');

/** A failure to show the traveler (never raw provider output). */
export interface PlanRunError {
  /** HTTP-style status, e.g. 503 when the AI service is unavailable. */
  statusCode: number;
  message: string;
}

export interface PlanRunRecord {
  runId: string;
  userId: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  request: unknown;
  currency: string | null;
  leaseOwner: string | null;
  leaseUntil: Date | null;
  error: PlanRunError | null;
  refunded: boolean;
  updatedAt: Date;
}

export interface NewPlanRun {
  runId: string;
  userId: string;
  destination: string;
  startDate?: string | null;
  endDate?: string | null;
  /** The traveler's trip request, returned to them by "continue planning". */
  request?: unknown;
  currency?: string | null;
}

/** One unfinished run, for "continue planning". */
export interface PlanRunSummary {
  runId: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  /** The request it was started with, to refill the form; null if unknown. */
  request: unknown;
  currency: string | null;
  /** Someone is working on it right now (drafting). */
  running: boolean;
  updatedAt: Date;
}

/**
 * Bookkeeping for planner runs, shared by every API instance (see
 * plannerRun.model). Every "only one of us" rule is a single conditional
 * update, never read-then-write.
 */
export interface PlannerRuns {
  /** Records a new run, already leased to the instance starting it. */
  create(run: NewPlanRun, owner: string, leaseUntil: Date): Promise<void>;
  /**
   * Takes the run for `owner` until `leaseUntil` if nobody holds it, or the
   * holder's lease ran out. Of two racers exactly one gets true.
   */
  acquire(
    runId: string,
    userId: string,
    owner: string,
    now: Date,
    leaseUntil: Date,
  ): Promise<boolean>;
  /** Extends a lease this owner still holds; false if it was lost. */
  renew(runId: string, owner: string, leaseUntil: Date): Promise<boolean>;
  /** Gives the run back, recording the failure to show, if any. */
  release(runId: string, owner: string, error?: PlanRunError): Promise<void>;
  get(runId: string, userId: string): Promise<PlanRunRecord | null>;
  /** Removes and returns the pending failure, so one poll shows it. */
  takeError(runId: string): Promise<PlanRunError | null>;
  /** True the first time only: a run's AI use is refunded at most once. */
  markRefunded(runId: string): Promise<boolean>;
  remove(runId: string): Promise<void>;
  /** The traveler's unfinished runs, newest first. */
  listActive(userId: string, now?: Date): Promise<PlanRunSummary[]>;
}

/** Someone holds the run's lease right now. */
export function isRunning(
  run: Pick<PlanRunRecord, 'leaseUntil'> | null,
  now: Date,
) {
  return Boolean(run?.leaseUntil && run.leaseUntil.getTime() > now.getTime());
}

/** Its holder stopped without giving it back (crash, redeploy). */
export function isAbandoned(
  run: Pick<PlanRunRecord, 'leaseUntil'> | null,
  now: Date,
) {
  return Boolean(run?.leaseUntil && run.leaseUntil.getTime() <= now.getTime());
}

const TTL_MS = PLANNER_RUN_TTL_SECONDS * 1000;
const MAX_ACTIVE_LISTED = 5;

const isDuplicateKey = (error: unknown) =>
  (error as { code?: number })?.code === 11000;

type RunDoc = PlannerRun & { updatedAt: Date };

function toRecord(doc: RunDoc): PlanRunRecord {
  return {
    runId: doc._id,
    userId: doc.userId,
    destination: doc.destination,
    startDate: doc.startDate ?? null,
    endDate: doc.endDate ?? null,
    request: doc.request ?? null,
    currency: doc.currency ?? null,
    leaseOwner: doc.leaseOwner ?? null,
    leaseUntil: doc.leaseUntil ?? null,
    error: (doc.error as PlanRunError | null) ?? null,
    refunded: Boolean(doc.refunded),
    updatedAt: doc.updatedAt,
  };
}

function toSummary(run: PlanRunRecord, now: Date): PlanRunSummary {
  return {
    runId: run.runId,
    destination: run.destination,
    startDate: run.startDate,
    endDate: run.endDate,
    request: run.request,
    currency: run.currency,
    running: isRunning(run, now),
    updatedAt: run.updatedAt,
  };
}

@Injectable()
export class MongoPlannerRunStore implements PlannerRuns {
  constructor(
    @InjectModel('PlannerRun') private readonly model: Model<PlannerRun>,
  ) {}

  async create(run: NewPlanRun, owner: string, leaseUntil: Date) {
    await this.model.create({
      _id: run.runId,
      userId: run.userId,
      destination: run.destination.slice(0, 200),
      startDate: run.startDate ?? null,
      endDate: run.endDate ?? null,
      request: run.request ?? null,
      currency: run.currency ?? null,
      leaseOwner: owner,
      leaseUntil,
      expiresAt: new Date(Date.now() + TTL_MS),
    });
  }

  /**
   * A run from before this store existed has no document yet; the upsert adds
   * one, and a second racer then hits the duplicate key and loses. Another
   * user's run id also lands on the duplicate key, so it can't be taken.
   */
  async acquire(
    runId: string,
    userId: string,
    owner: string,
    now: Date,
    leaseUntil: Date,
  ) {
    try {
      const run = await this.model
        .findOneAndUpdate(
          {
            _id: runId,
            userId,
            $or: [{ leaseUntil: null }, { leaseUntil: { $lte: now } }],
          },
          {
            $set: {
              leaseOwner: owner,
              leaseUntil,
              expiresAt: new Date(now.getTime() + TTL_MS),
            },
            $setOnInsert: { destination: 'your trip' },
          },
          { upsert: true, new: true },
        )
        .lean<RunDoc>()
        .exec();

      return run?.leaseOwner === owner;
    } catch (error) {
      if (isDuplicateKey(error)) return false;
      throw error;
    }
  }

  async renew(runId: string, owner: string, leaseUntil: Date) {
    const result = await this.model
      .updateOne({ _id: runId, leaseOwner: owner }, { $set: { leaseUntil } })
      .exec();

    return result.matchedCount === 1;
  }

  async release(runId: string, owner: string, error?: PlanRunError) {
    await this.model
      .updateOne(
        { _id: runId, leaseOwner: owner },
        {
          $set: {
            leaseOwner: null,
            leaseUntil: null,
            ...(error && { error }),
            expiresAt: new Date(Date.now() + TTL_MS),
          },
        },
      )
      .exec();
  }

  async get(runId: string, userId: string) {
    const doc = await this.model
      .findOne({ _id: runId, userId })
      .lean<RunDoc>()
      .exec();

    return doc ? toRecord(doc) : null;
  }

  async takeError(runId: string) {
    const before = await this.model
      .findOneAndUpdate(
        { _id: runId, error: { $ne: null } },
        { $set: { error: null } },
      )
      .lean<RunDoc>()
      .exec();

    return (before?.error as PlanRunError | null) ?? null;
  }

  async markRefunded(runId: string) {
    const result = await this.model
      .updateOne(
        { _id: runId, refunded: { $ne: true } },
        { $set: { refunded: true } },
      )
      .exec();

    return result.modifiedCount === 1;
  }

  async remove(runId: string) {
    await this.model.deleteOne({ _id: runId }).exec();
  }

  async listActive(userId: string, now = new Date()) {
    const docs = await this.model
      .find({ userId, expiresAt: { $gt: now } })
      .sort({ updatedAt: -1 })
      .limit(MAX_ACTIVE_LISTED)
      .lean<RunDoc[]>()
      .exec();

    return docs.map((doc) => toSummary(toRecord(doc), now));
  }
}

/**
 * The same rules in one process's memory: for tests, which share one
 * instance between two services to play "two API instances".
 */
export class InMemoryPlannerRunStore implements PlannerRuns {
  readonly runs = new Map<string, PlanRunRecord>();

  create(run: NewPlanRun, owner: string, leaseUntil: Date) {
    this.runs.set(run.runId, {
      runId: run.runId,
      userId: run.userId,
      destination: run.destination,
      startDate: run.startDate ?? null,
      endDate: run.endDate ?? null,
      request: run.request ?? null,
      currency: run.currency ?? null,
      leaseOwner: owner,
      leaseUntil,
      error: null,
      refunded: false,
      updatedAt: new Date(),
    });
    return Promise.resolve();
  }

  acquire(
    runId: string,
    userId: string,
    owner: string,
    now: Date,
    leaseUntil: Date,
  ) {
    const run = this.runs.get(runId);

    if (!run) {
      return this.create(
        { runId, userId, destination: 'your trip' },
        owner,
        leaseUntil,
      ).then(() => true);
    }
    if (run.userId !== userId || isRunning(run, now)) {
      return Promise.resolve(false);
    }

    Object.assign(run, { leaseOwner: owner, leaseUntil, updatedAt: now });
    return Promise.resolve(true);
  }

  renew(runId: string, owner: string, leaseUntil: Date) {
    const run = this.runs.get(runId);
    if (run?.leaseOwner !== owner) return Promise.resolve(false);
    run.leaseUntil = leaseUntil;
    return Promise.resolve(true);
  }

  release(runId: string, owner: string, error?: PlanRunError) {
    const run = this.runs.get(runId);
    if (run?.leaseOwner === owner) {
      Object.assign(run, {
        leaseOwner: null,
        leaseUntil: null,
        updatedAt: new Date(),
        ...(error && { error }),
      });
    }
    return Promise.resolve();
  }

  get(runId: string, userId: string) {
    const run = this.runs.get(runId);
    return Promise.resolve(run?.userId === userId ? { ...run } : null);
  }

  takeError(runId: string) {
    const run = this.runs.get(runId);
    const error = run?.error ?? null;
    if (run) run.error = null;
    return Promise.resolve(error);
  }

  markRefunded(runId: string) {
    const run = this.runs.get(runId);
    if (!run || run.refunded) return Promise.resolve(false);
    run.refunded = true;
    return Promise.resolve(true);
  }

  remove(runId: string) {
    this.runs.delete(runId);
    return Promise.resolve();
  }

  listActive(userId: string, now = new Date()) {
    return Promise.resolve(
      [...this.runs.values()]
        .filter((run) => run.userId === userId)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, MAX_ACTIVE_LISTED)
        .map((run) => toSummary(run, now)),
    );
  }

  /** Test helper: every lease runs out, as if its holder had died. */
  expireLeases() {
    for (const run of this.runs.values()) {
      if (run.leaseUntil) run.leaseUntil = new Date(0);
    }
  }
}
