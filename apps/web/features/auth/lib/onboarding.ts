import type {
  TravelDNACategory,
  TravelDNATrait,
} from "@/features/travel-dna/types";

import type { OnboardingState } from "../types";

/**
 * Onboarding answers as Travel DNA traits. These are what the traveler said
 * about themselves, so they start at moderate scores; reflections and
 * memories refine them later.
 */
const GOALS: Record<string, [TravelDNACategory, number][]> = {
  food: [["food", 75]],
  nature: [["nature", 75]],
  photography: [["photography", 75]],
  adventure: [["adventure", 75]],
  culture: [["culture", 75]],
  relax: [["wellness", 75]],
  roadtrip: [["adventure", 60]],
  luxury: [["luxury", 75]],
};

const PERSONALITY: Record<string, [TravelDNACategory, number][]> = {
  slow: [
    ["culture", 70],
    ["food", 60],
  ],
  coastal: [
    ["nature", 65],
    ["wellness", 60],
  ],
  food: [["food", 70]],
  nature: [["nature", 70]],
};

const RHYTHM: Record<string, [TravelDNACategory, number][]> = {
  slow: [["wellness", 55]],
  fast: [["adventure", 55]],
};

export function traitsFromAnswers(
  answers: Pick<OnboardingState, "goals" | "personality" | "rhythm">,
  existing: TravelDNATrait[] = [],
): TravelDNATrait[] {
  const best = new Map<TravelDNACategory, number>(
    existing.map((t) => [t.category, t.score]),
  );
  const add = (pairs: [TravelDNACategory, number][] | undefined) => {
    for (const [category, score] of pairs ?? []) {
      best.set(category, Math.max(best.get(category) ?? 0, score));
    }
  };

  answers.goals.forEach((id) => add(GOALS[id]));
  answers.personality.forEach((id) => add(PERSONALITY[id]));
  if (answers.rhythm) add(RHYTHM[answers.rhythm]);

  return [...best].map(([category, score]) => ({ category, score }));
}
