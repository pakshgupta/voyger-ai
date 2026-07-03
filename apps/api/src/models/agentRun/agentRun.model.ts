import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { AgentRunStatus, AgentType } from "./agentRun.enums";

const AgentRunSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      default: null,
    },

    agent: {
      type: String,
      enum: Object.values(AgentType),
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(AgentRunStatus),
      default: AgentRunStatus.RUNNING,
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    finishedAt: {
      type: Date,
      default: null,
    },

    inputTokens: Number,

    outputTokens: Number,

    latencyMs: Number,

    error: {
      type: String,
      default: null,
    },
  },
  {
    collection: "agent_runs",
  },
);

applyBaseSchema(AgentRunSchema);

export type AgentRunDocument = InferSchemaType<typeof AgentRunSchema>;

export const AgentRunModel: Model<AgentRunDocument> = model(
  "AgentRun",
  AgentRunSchema,
);
