import { z } from 'zod';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()
    .optional();

/** Someone to tell if something happens on a trip. */
export const EmergencyContactSchema = z.object({
  name: z.string().trim().min(1, 'Add a name').max(80),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9][0-9\s-]{6,18}$/,
      'Use a phone number with the country code, e.g. +91 98765 43210',
    ),
  relation: optionalText(40),
});

export type EmergencyContact = z.infer<typeof EmergencyContactSchema>;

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
  emergencyContacts: z.array(EmergencyContactSchema).max(5).optional(),
  /** For friends to pay you back: "name@bank". */
  upiId: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/,
      'Use a UPI ID like name@okicici',
    )
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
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
  upiId: string | null;
  emergencyContacts: {
    name: string;
    phone: string;
    relation: string | null;
  }[];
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
