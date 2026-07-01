import { Schema } from "mongoose";

import { ActorType } from "./actor.types";

export const BaseSchemaFields = {
  createdByActor: {
    type: {
      type: String,
      enum: Object.values(ActorType),
      default: ActorType.USER,
    },

    id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    name: {
      type: String,
      default: null,
    },
  },

  updatedByActor: {
    type: {
      type: String,
      enum: Object.values(ActorType),
      default: ActorType.USER,
    },

    id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    name: {
      type: String,
      default: null,
    },
  },

  isDeleted: {
    type: Boolean,
    default: false,
    index: true,
  },

  deletedAt: {
    type: Date,
    default: null,
  },

  version: {
    type: Number,
    default: 1,
  },

  metadata: {
    type: Schema.Types.Mixed,
    default: {},
  },
} as const;
