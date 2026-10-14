import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';

/**
 * What a trip was planned from, kept so a saved trip shows what the review
 * showed: the live options (with photos and coordinates), the weather at
 * planning time, the hotel Voyager recommended and the traveler's picks.
 *
 * One per trip. The shapes are written only by the server (TripOptions,
 * PlanPicks), so they are stored as-is rather than modelled field by field.
 */
const TripPlanContextSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      unique: true,
      index: true,
    },

    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    currency: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },

    /** The hotel Voyager recommended: { name, reason } or null. */
    stay: {
      type: Schema.Types.Mixed,
      default: null,
    },

    /** TripOptions as gathered for the plan; null if none were gathered. */
    options: {
      type: Schema.Types.Mixed,
      default: null,
    },

    /** PlanPicks the plan was last rebuilt around, or null. */
    picks: {
      type: Schema.Types.Mixed,
      default: null,
    },

    version: {
      type: Number,
      default: 1,
    },
  },
  {
    collection: 'trip_plan_contexts',
    // Mixed fields can hold empty objects; keep them.
    minimize: false,
  },
);

applyBaseSchema(TripPlanContextSchema);

export type TripPlanContext = InferSchemaType<typeof TripPlanContextSchema>;
export type TripPlanContextDocument = HydratedDocument<TripPlanContext>;
export { TripPlanContextSchema };
