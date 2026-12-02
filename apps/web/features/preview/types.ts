/** GET /preview: a first look at a trip, before signing up. No AI. */
export interface PreviewWay {
  mode: "train" | "road" | "flight" | "local";
  title: string;
  detail: string;
  /** One person, one way, in rupees. */
  fare?: { low: number; high: number; basis: string };
  hours?: number;
}

export interface TripPreview {
  from: string;
  to: string;
  days: number;
  travelers: number;
  straightKm: number | null;
  domestic: boolean;
  arrival: string;
  ways: PreviewWay[];
  budget: {
    amount: number;
    verdict: "short" | "tight" | "workable";
    perPersonDay: number;
    note: string;
  } | null;
  budgetNote: string | null;
  emergency: { country: string | null; number: string; label: string; known: boolean };
}

export interface PreviewParams {
  from: string;
  to: string;
  days: number;
  travelers: number;
  budget: number | null;
}
