import { InferSchemaType, Model, Schema, model } from "mongoose";

import { applyBaseSchema } from "../../common/database";

const UserProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    preferredName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    avatarMediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },

    bio: {
      type: String,
      default: null,
      maxlength: 300,
      trim: true,
    },

    countryCode: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 2,
      maxlength: 2,
    },

    timezone: {
      type: String,
      required: true,
      trim: true,
    },

    locale: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    collection: "user_profiles",
  },
);

applyBaseSchema(UserProfileSchema);

UserProfileSchema.index({
  countryCode: 1,
});

export type UserProfileDocument = InferSchemaType<typeof UserProfileSchema>;

export const UserProfileModel: Model<UserProfileDocument> =
  model<UserProfileDocument>("UserProfile", UserProfileSchema);
