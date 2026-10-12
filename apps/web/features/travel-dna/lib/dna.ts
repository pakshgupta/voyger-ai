import {
  Camera,
  Flower2,
  Gem,
  Landmark,
  Moon,
  Mountain,
  ShoppingBag,
  Theater,
  Trees,
  UtensilsCrossed,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { TravelDNACategory, TravelDNATrait } from "../types";

export const CATEGORY_META: Record<
  TravelDNACategory,
  { label: string; icon: LucideIcon }
> = {
  adventure: { label: "Adventure", icon: Mountain },
  luxury: { label: "Luxury", icon: Gem },
  nature: { label: "Nature", icon: Trees },
  photography: { label: "Photography", icon: Camera },
  food: { label: "Food", icon: UtensilsCrossed },
  history: { label: "History", icon: Landmark },
  culture: { label: "Culture", icon: Theater },
  nightlife: { label: "Nightlife", icon: Moon },
  shopping: { label: "Shopping", icon: ShoppingBag },
  wellness: { label: "Wellness", icon: Flower2 },
  family: { label: "Family", icon: Users },
  budget: { label: "Budget-minded", icon: Wallet },
};

export const byScore = <T extends TravelDNATrait>(traits: T[]): T[] =>
  [...traits].sort((a, b) => b.score - a.score);

export type TraitChange =
  | { kind: "new" }
  | { kind: "up" | "down"; by: number }
  | { kind: "same" };

/** How a proposed score compares with what is currently saved. */
export function changeFor(
  proposed: TravelDNATrait,
  current: TravelDNATrait[] | undefined,
): TraitChange {
  const before = current?.find((t) => t.category === proposed.category);

  if (!before) return { kind: "new" };

  const diff = proposed.score - before.score;

  if (diff === 0) return { kind: "same" };

  return { kind: diff > 0 ? "up" : "down", by: Math.abs(diff) };
}

/** Saved traits the new proposal no longer includes (saving drops them). */
export function droppedTraits(
  proposed: TravelDNATrait[],
  current: TravelDNATrait[] | undefined,
): TravelDNATrait[] {
  return (current ?? []).filter(
    (c) => !proposed.some((p) => p.category === c.category),
  );
}
