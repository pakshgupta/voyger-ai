import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';

/**
 * A private link that shows a trip to the traveler's family: where they
 * stay, how they travel, the day plan and the emergency numbers.
 *
 * Only a SHA-256 hash of the link's token is stored, so the database alone
 * can't be used to open a trip. One live link per trip: making a new one
 * revokes the old. Links stop working a week after the trip ends.
 */
const TripShareSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },

    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'trip_shares',
  },
);

applyBaseSchema(TripShareSchema);

export type TripShare = InferSchemaType<typeof TripShareSchema>;
export type TripShareDocument = HydratedDocument<TripShare>;
export { TripShareSchema };
