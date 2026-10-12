import type { VariantProps } from "class-variance-authority";

import type { badgeVariants } from "@/components/ui/badge";

import type { MemoryType, ReflectionMood } from "../types";

type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];

/** Friendly names for the AI-memory taxonomy, in the order we list them. */
export const MEMORY_KINDS: {
  type: MemoryType;
  label: string;
  plural: string;
  hint: string;
  variant: BadgeVariant;
}[] = [
  {
    type: "episodic",
    label: "Moment",
    plural: "Moments",
    hint: "Something that happened: a place, a meal, a view.",
    variant: "info",
  },
  {
    type: "emotional",
    label: "Feeling",
    plural: "Feelings",
    hint: "How a moment made you feel.",
    variant: "accent",
  },
  {
    type: "semantic",
    label: "Preference",
    plural: "Preferences",
    hint: "Something you like or dislike when you travel.",
    variant: "fresh",
  },
  {
    type: "procedural",
    label: "Habit",
    plural: "Habits",
    hint: "How you like to do things, like packing or pacing.",
    variant: "secondary",
  },
];

export const kindOf = (type: MemoryType) =>
  MEMORY_KINDS.find((k) => k.type === type) ?? MEMORY_KINDS[0]!;

const MOODS: Record<ReflectionMood, string> = {
  RELAXED: "Relaxed",
  ADVENTUROUS: "Adventurous",
  CULTURAL: "Cultural",
  ROMANTIC: "Romantic",
  LUXURY: "Luxurious",
  FAMILY: "Family",
  BUSINESS: "Business",
  SPIRITUAL: "Spiritual",
  NATURE: "Nature",
  FOOD: "Foodie",
  UNKNOWN: "Reflective",
};

export const moodLabel = (mood: ReflectionMood) => MOODS[mood] ?? "Reflective";

export const MAX_TAGS = 8;

/** "Food, Sunset, café" -> ["food", "sunset", "café"]; deduped, capped. */
export function parseTags(raw: string): string[] {
  const tags = raw
    .split(/[,\n]/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0 && t.length <= 30);

  return [...new Set(tags)].slice(0, MAX_TAGS);
}

export { requestErrorMessage as memoryErrorMessage } from "@/lib/errors";
