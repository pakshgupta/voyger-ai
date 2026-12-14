import { InferSchemaType, Schema } from 'mongoose';

/**
 * Bookkeeping for one planner run, shared by every API instance. The run's
 * graph state lives in the LangGraph checkpoints; this holds what used to be
 * in each process's memory:
 * - who is working on the run right now (a lease that expires, so a crashed
 *   or redeployed worker never blocks it for good),
 * - a background failure waiting to be shown,
 * - whether its AI use was already refunded,
 * - a summary, so the traveler can find the run again from any tab.
 *
 * Expires with the checkpoints: two days after it was last touched.
 */
const PlannerRunSchema = new Schema(
  {
    /** The run id (a UUID), also part of the checkpoint thread id. */
    _id: { type: String, required: true },

    userId: { type: String, required: true },

    destination: { type: String, required: true, maxlength: 200 },
    startDate: { type: String, default: null },
    endDate: { type: String, default: null },

    /**
     * The trip request the run was started with (the traveler's own form
     * input) and its currency, so "continue planning" in a new tab can show
     * and edit the same details.
     */
    request: { type: Schema.Types.Mixed, default: null },
    currency: { type: String, default: null },

    /** The instance working on the run, until `leaseUntil`. */
    leaseOwner: { type: String, default: null },
    leaseUntil: { type: Date, default: null },

    /** { statusCode, message } of the last background failure, until shown. */
    error: { type: Schema.Types.Mixed, default: null },

    refunded: { type: Boolean, default: false },

    expiresAt: { type: Date, required: true },
  },
  {
    collection: 'planner_runs',
    timestamps: true,
    minimize: false,
  },
);

PlannerRunSchema.index({ userId: 1, updatedAt: -1 });
PlannerRunSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type PlannerRun = InferSchemaType<typeof PlannerRunSchema> & {
  _id: string;
};
export { PlannerRunSchema };
