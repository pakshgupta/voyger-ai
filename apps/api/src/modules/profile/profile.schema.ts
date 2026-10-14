import { z } from 'zod';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()
    .optional();

/** What a traveler can change about themselves. Omitted fields are kept. */
export const UpdateProfileSchema = z.object({
  preferredName: optionalText(80),
  bio: optionalText(300),
  homeCity: optionalText(120),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, 'Use a 3-letter currency code')
    .transform((value) => value.toUpperCase())
    .nullable()
    .optional(),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export interface Milestone {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  /** Progress towards it, e.g. 1 of 3. */
  progress: { current: number; target: number };
}

export interface ProfileView {
  email: string;
  preferredName: string | null;
  bio: string | null;
  homeCity: string | null;
  currency: string | null;
  memberSince: string;
  stats: {
    trips: number;
    upcomingTrips: number;
    pastTrips: number;
    daysPlanned: number;
    places: number;
    memories: number;
    reflections: number;
    hasTravelDna: boolean;
  };
  /** Destinations from saved trips, most visited first. */
  places: { name: string; trips: number }[];
  milestones: Milestone[];
}
