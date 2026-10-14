import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { ClientSession, Connection, Model } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';
import type { Trip } from 'src/models/trip/trip.model';
import type { TripPlanContext } from 'src/models/trip/tripPlanContext.model';
import type { TripPlanDocuments } from './tripPlan.types';

const TRANSACTION_UNSUPPORTED_PATTERNS = [
  'Transaction numbers are only allowed on a replica set member or mongos',
  'does not support transactions',
  'Transactions are not supported',
];

/**
 * True when the server rejected the transaction because it is a standalone
 * deployment (nothing was written), as opposed to a real write failure.
 */
export function isTransactionUnsupportedError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const { code, codeName } = error as Error & {
    code?: number;
    codeName?: string;
  };
  if (code === 20 && codeName === 'IllegalOperation') return true;
  return TRANSACTION_UNSUPPORTED_PATTERNS.some((p) =>
    error.message.includes(p),
  );
}

/**
 * Persists a trip graph all-or-nothing. Uses a MongoDB transaction when the
 * deployment supports one (replica set / mongos); otherwise falls back to
 * compensating deletes. In both modes children are written before the trip,
 * so a partially saved plan is never reachable through the trip.
 */
@Injectable()
export class TripPlanPersistence {
  private readonly logger = new Logger(TripPlanPersistence.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
    @InjectModel('TripPlanContext')
    private readonly contextModel: Model<TripPlanContext>,
  ) {}

  async save(plan: TripPlanDocuments): Promise<void> {
    try {
      await this.connection.transaction((session) =>
        this.insertAll(plan, session),
      );
      return;
    } catch (error) {
      if (!isTransactionUnsupportedError(error)) throw error;
      this.logger.warn(
        'MongoDB transactions unavailable; saving trip plan with compensating cleanup',
      );
    }

    await this.saveWithCompensation(plan);
  }

  private async insertAll(plan: TripPlanDocuments, session?: ClientSession) {
    const options = { session };
    await this.activityModel.insertMany(plan.activities, options);
    await this.dayModel.insertMany(plan.days, options);
    await this.stayModel.insertMany(plan.stays, options);
    if (plan.context) {
      await this.contextModel.insertMany([plan.context], options);
    }
    await this.tripModel.insertMany([plan.trip], options);
  }

  private async saveWithCompensation(plan: TripPlanDocuments) {
    try {
      await this.insertAll(plan);
    } catch (error) {
      await this.compensate(plan);
      throw error;
    }
  }

  /** Best-effort removal of everything this plan may have written. */
  private async compensate(plan: TripPlanDocuments) {
    const ids = (docs: Array<{ _id: unknown }>) => ({
      _id: { $in: docs.map((d) => d._id) },
    });

    const cleanups: Array<[string, () => Promise<unknown>]> = [
      ['trip', () => this.tripModel.deleteMany(ids([plan.trip]))],
      ['stays', () => this.stayModel.deleteMany(ids(plan.stays))],
      ['days', () => this.dayModel.deleteMany(ids(plan.days))],
      ['activities', () => this.activityModel.deleteMany(ids(plan.activities))],
      [
        'plan context',
        () =>
          this.contextModel.deleteMany(ids(plan.context ? [plan.context] : [])),
      ],
    ];

    for (const [label, cleanup] of cleanups) {
      try {
        await cleanup();
      } catch (cleanupError) {
        this.logger.error(
          `Failed to clean up ${label} for trip ${String(plan.trip._id)}; manual cleanup required`,
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }
    }
  }
}
