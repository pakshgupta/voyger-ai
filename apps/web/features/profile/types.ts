import type { EmergencyContact } from "@/features/safety/types";

/** Shapes of the profile API (`/profile/me`). Every number is real. */

export interface Milestone {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  progress: { current: number; target: number };
}

export interface Profile {
  email: string;
  preferredName: string | null;
  bio: string | null;
  homeCity: string | null;
  currency: string | null;
  /** People to tell if something happens on a trip. */
  emergencyContacts: EmergencyContact[];
  /** So friends on a shared trip can pay you back in one tap. */
  upiId: string | null;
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
  places: { name: string; trips: number }[];
  milestones: Milestone[];
}

export interface ProfileUpdate {
  preferredName?: string | null;
  bio?: string | null;
  homeCity?: string | null;
  currency?: string | null;
  upiId?: string | null;
  emergencyContacts?: { name: string; phone: string; relation?: string | null }[];
}
