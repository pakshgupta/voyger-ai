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

    /** For friends to pay back shared trip expenses (UPI), e.g. "asha@okicici". */
    upiId: {
      type: String,
      default: null,
      trim: true,
      maxlength: 100,
    },
    /** People to tell if something happens on a trip (at most 5). */
    emergencyContacts: {
      type: [
        {
          _id: false,
          name: { type: String, required: true, trim: true, maxlength: 80 },
          /** With the country code, e.g. "+91 98765 43210". */
          phone: { type: String, required: true, trim: true, maxlength: 20 },
          relation: { type: String, default: null, trim: true, maxlength: 40 },
        },
      ],
      default: [],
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

/** One of `emergencyContacts` (Mongoose infers the array loosely). */
export interface EmergencyContactRecord {
  name: string;
  phone: string;
  relation?: string | null;
}

export type UserProfile = InferSchemaType<typeof UserProfileSchema>;
export type UserProfileDocument = HydratedDocument<UserProfile>;
export { UserProfileSchema };
