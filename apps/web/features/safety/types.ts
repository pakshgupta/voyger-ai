/** Shapes of the safety API (`/trips/:id/safety`, `/shared/:token`). */

export interface EmergencyNumber {
  label: string;
  number: string;
  primary?: boolean;
}

export type HelpKind = "hospital" | "police" | "pharmacy";

export interface HelpPlace {
  /** In English when the map has it. */
  name: string;
  /** As written locally, to show a driver. */
  localName?: string;
  kind: HelpKind;
  km: number;
  address?: string;
  phone?: string;
  mapUrl: string;
  open24h?: boolean;
  /** A hospital with an emergency department. */
  emergency?: boolean;
}

export interface HelpLink {
  label: string;
  url: string;
}

export interface Guide {
  id: "medical" | "documents" | "theft" | "disaster" | "lost_contact";
  title: string;
  steps: string[];
  links?: HelpLink[];
}

export interface EmergencyContact {
  name: string;
  /** With the country code. */
  phone: string;
  relation: string | null;
}

export interface TripSafety {
  destination: string;
  country: { code: string | null; name: string | null; abroad: boolean };
  emergency: { known: boolean; numbers: EmergencyNumber[]; notes: string[] };
  around: { label: string; latitude: number; longitude: number } | null;
  nearby: Record<HelpKind, HelpPlace[]>;
  consular: HelpLink[];
  guides: Guide[];
  contacts: EmergencyContact[];
  share: { active: boolean; expiresAt: string | null };
  /** False for friends who joined: only the owner makes a family link. */
  canShare?: boolean;
}

export interface ShareLink {
  /** Shown once: only its hash is kept on the server. */
  token: string;
  expiresAt: string;
}

export interface SharedTrip {
  sharedBy: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  stay: { name: string; mapUrl: string | null } | null;
  travel: { title: string; legs: string[] } | null;
  days: { date: string; title: string; plans: { time: string; title: string }[] }[];
  emergency: { country: string | null; numbers: EmergencyNumber[] };
  consular: HelpLink | null;
  expiresAt: string;
}
