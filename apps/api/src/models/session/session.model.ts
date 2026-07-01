import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { DeviceType, SessionStatus } from "./session.enums";

const SessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    refreshTokenHash: {
      type: String,
      required: true,
    },

    deviceType: {
      type: String,
      enum: Object.values(DeviceType),
      default: DeviceType.WEB,
    },

    deviceName: {
      type: String,
      default: null,
      trim: true,
    },

    ipAddress: {
      type: String,
      default: null,
    },

    userAgent: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: Object.values(SessionStatus),
      default: SessionStatus.ACTIVE,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: "sessions",
  },
);

applyBaseSchema(SessionSchema);

SessionSchema.index({
  userId: 1,
  status: 1,
});

SessionSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  },
);

export type SessionDocument = InferSchemaType<typeof SessionSchema>;

export const SessionModel: Model<SessionDocument> = model<SessionDocument>(
  "Session",
  SessionSchema,
);
