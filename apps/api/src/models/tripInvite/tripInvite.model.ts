import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';

/**
 * A link to join a trip as a member. Like family links, only a SHA-256 hash
 * of the token is stored; one live invite per trip (a new one replaces the
 * old); invites stop working when the trip ends.
 */
const TripInviteSchema = new Schema(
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
    collection: 'trip_invites',
  },
);

applyBaseSchema(TripInviteSchema);

export type TripInvite = InferSchemaType<typeof TripInviteSchema>;
export type TripInviteDocument = HydratedDocument<TripInvite>;
export { TripInviteSchema };
