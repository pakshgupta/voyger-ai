import { InferSchemaType, Schema } from 'mongoose';

/** Non-admin AI uses per UTC day, across all accounts. */
export const AiDailyUsageSchema = new Schema(
  {
    /** yyyy-MM-dd (UTC). */
    day: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0, min: 0 },
    // Old days aren't needed; Mongo drops them after 30 days.
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
  },
  { collection: 'ai_daily_usage', versionKey: false },
);

export type AiDailyUsage = InferSchemaType<typeof AiDailyUsageSchema>;
