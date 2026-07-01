import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { TravelerRole, TravelerStatus } from "./traveler.enums";

const TravelerSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    preferredName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    email: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },

    phoneNumber: {
      type: String,
      default: null,
      trim: true,
    },

    avatarMediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },

    role: {
      type: String,
      enum: Object.values(TravelerRole),
      default: TravelerRole.MEMBER,
    },

    status: {
      type: String,
      enum: Object.values(TravelerStatus),
      default: TravelerStatus.CONFIRMED,
    },
  },
  {
    collection: "travelers",
  },
);

applyBaseSchema(TravelerSchema);

/**
 * A user can only appear once in a trip.
 */
TravelerSchema.index(
  {
    tripId: 1,
    userId: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      userId: {
        $exists: true,
        $ne: null,
      },
    },
  },
);

TravelerSchema.index(
  {
    tripId: 1,
    email: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      email: {
        $exists: true,
        $ne: null,
      },
    },
  },
);

TravelerSchema.index({
  tripId: 1,
  status: 1,
});

export type TravelerDocument = InferSchemaType<typeof TravelerSchema>;

export const TravelerModel: Model<TravelerDocument> = model<TravelerDocument>(
  "Traveler",
  TravelerSchema,
);
