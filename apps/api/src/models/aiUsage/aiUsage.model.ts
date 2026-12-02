import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

/**
 * One AI call: which task, which model, how many tokens, what it cost.
 * Kept for 180 days so cost per user, per task and per model can be read
 * from real calls instead of estimates.
 */
const AiUsageSchema = new Schema(
  {
    requestId: { type: String, default: null },
    userId: { type: String, default: null, index: true },
    task: { type: String, required: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    cachedInputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    reasoningTokens: { type: Number, default: 0 },
    estimatedCostUsd: { type: Number, default: 0 },
    /** False when the model has no price configured, so the cost is unknown. */
    priced: { type: Boolean, default: true },
    success: { type: Boolean, required: true },
    error: { type: String, default: null },
    durationMs: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'ai_usage', versionKey: false },
);

AiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 3600 });
AiUsageSchema.index({ task: 1, createdAt: -1 });

export type AiUsage = InferSchemaType<typeof AiUsageSchema>;
export type AiUsageDocument = HydratedDocument<AiUsage>;
export { AiUsageSchema };
