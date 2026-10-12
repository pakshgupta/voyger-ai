export type TravelDNACategory =
  | "adventure"
  | "luxury"
  | "nature"
  | "photography"
  | "food"
  | "history"
  | "culture"
  | "nightlife"
  | "shopping"
  | "wellness"
  | "family"
  | "budget";

export interface TravelDNATrait {
  category: TravelDNACategory;
  /** 0-100 */
  score: number;
}

export interface TravelDNA {
  traits: TravelDNATrait[];
  version: number;
  lastCalculatedAt: string;
}

/** A proposed trait carries the reason Voyager gave for the score. */
export interface ProposedTrait extends TravelDNATrait {
  evidence: string;
}

export interface TravelDNAProposal {
  traits: ProposedTrait[];
}
