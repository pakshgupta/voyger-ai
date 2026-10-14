import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';

/**
 * What a traveler tells Voyager about themselves. Everything is optional: a
 * profile starts empty and fills in as they use the app.
 */
const UserProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },

    preferredName: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80,
    },

    avatarMediaId: {
      type: Schema.Types.ObjectId,
      ref: 'Media',
      default: null,
    },

    bio: {
      type: String,
      default: null,
      maxlength: 300,
      trim: true,
    },

    /** Where trips usually start; pre-fills "Flying from" in the planner. */
    homeCity: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },

    /** ISO 4217; the planner's default currency. */
    currency: {
      type: String,
      default: null,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },

    countryCode: {
      type: String,
      default: null,
      uppercase: true,
      minlength: 2,
      maxlength: 2,
    },

    timezone: {
      type: String,
      default: null,
      trim: true,
    },

    locale: {
      type: String,
      default: null,
      trim: true,
    },
  },
  {
    collection: 'user_profiles',
  },
);

applyBaseSchema(UserProfileSchema);

export type UserProfile = InferSchemaType<typeof UserProfileSchema>;
export type UserProfileDocument = HydratedDocument<UserProfile>;
export { UserProfileSchema };
