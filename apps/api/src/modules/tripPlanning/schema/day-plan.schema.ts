import { z } from 'zod';
import {
  ActivityCategory,
  TimeOfDay,
} from '../../../models/activity/activity.enums';
import { MAX_DURATION, MIN_DURATION } from '../day-layout';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** "HH:mm", 24-hour. */
const clockTime = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour time like 09:30');

const duration = z.number().int().min(MIN_DURATION).max(MAX_DURATION);

/**
 * A day's plans in the order the traveler wants them. Every plan already on
 * the day must be listed; plans from other days of the same trip may be
 * included to move them here.
 */
export const DayLayoutSchema = z.object({
  items: z
    .array(
      z.object({
        id: objectId,
        timeOfDay: z.nativeEnum(TimeOfDay),
        /** Exact time to keep, or null to let it flow. */
        pinnedAt: clockTime.nullable(),
        duration,
      }),
    )
    .max(30),
  /** Loose plans start no earlier than this (e.g. now, when running late). */
  notBefore: clockTime.optional(),
});

export type DayLayoutInput = z.infer<typeof DayLayoutSchema>;

/** A plan the traveler adds to a day themselves. */
export const AddActivitySchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  category: z.nativeEnum(ActivityCategory).optional(),
  timeOfDay: z.nativeEnum(TimeOfDay),
  pinnedAt: clockTime.nullable().optional(),
  duration: duration.default(60),
  estimatedCost: z.number().min(0).max(1_000_000).optional(),
});

export type AddActivityInput = z.infer<typeof AddActivitySchema>;

/** Running behind: push the rest of today's loose plans later. */
export const ShiftDaySchema = z.object({
  /** The time now at the destination. */
  now: clockTime,
  by: z.number().int().min(5).max(240),
});

export type ShiftDayInput = z.infer<typeof ShiftDaySchema>;

/** Ask Voyager to reshape the rest of today. */
export const RethinkDaySchema = z.object({
  now: clockTime,
  /** "tired" | "rain" | "late" | "more", or the traveler's own words. */
  reason: z.string().trim().min(2).max(300),
});

export type RethinkDayInput = z.infer<typeof RethinkDaySchema>;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
