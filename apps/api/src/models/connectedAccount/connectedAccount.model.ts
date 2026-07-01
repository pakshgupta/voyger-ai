import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import {
  ConnectedAccountProvider,
  ConnectedAccountStatus,
} from "./connectedAccount.enums";

const ConnectedAccountSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    provider: {
      type: String,
      enum: Object.values(ConnectedAccountProvider),
      required: true,
    },

    providerAccountId: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },

    status: {
      type: String,
      enum: Object.values(ConnectedAccountStatus),
      default: ConnectedAccountStatus.ACTIVE,
    },

    connectedAt: {
      type: Date,
      default: Date.now,
    },

    lastSyncedAt: {
      type: Date,
      default: null,
    },

    scopes: {
      type: [String],
      default: [],
    },
  },
  {
    collection: "connected_accounts",
  },
);

applyBaseSchema(ConnectedAccountSchema);

ConnectedAccountSchema.index(
  {
    provider: 1,
    providerAccountId: 1,
  },
  {
    unique: true,
  },
);

ConnectedAccountSchema.index({
  userId: 1,
  provider: 1,
});

export type ConnectedAccountDocument = InferSchemaType<
  typeof ConnectedAccountSchema
>;

export const ConnectedAccountModel: Model<ConnectedAccountDocument> =
  model<ConnectedAccountDocument>("ConnectedAccount", ConnectedAccountSchema);
