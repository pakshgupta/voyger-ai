"use client";

import { create } from "zustand";

import { OnboardingState, TravelRhythm } from "../types";

interface Store extends OnboardingState {
  setName: (name: string) => void;

  togglePersonality: (id: string) => void;

  toggleDestination: (id: string) => void;

  toggleGoal: (id: string) => void;

  setRhythm: (value: TravelRhythm) => void;

  reset: () => void;
}

export const useOnboardingStore = create<Store>((set) => ({
  name: "",

  personality: [],

  destinations: [],

  goals: [],

  rhythm: undefined,

  setName: (name) =>
    set({
      name,
    }),

  togglePersonality: (id) =>
    set((state) => ({
      personality: state.personality.includes(id)
        ? state.personality.filter((item) => item !== id)
        : [...state.personality, id],
    })),

  toggleDestination: (id) =>
    set((state) => ({
      destinations: state.destinations.includes(id)
        ? state.destinations.filter((item) => item !== id)
        : [...state.destinations, id],
    })),

  toggleGoal: (id) =>
    set((state) => ({
      goals: state.goals.includes(id)
        ? state.goals.filter((item) => item !== id)
        : [...state.goals, id],
    })),

  setRhythm: (rhythm) =>
    set({
      rhythm,
    }),

  reset: () =>
    set({
      name: "",

      personality: [],

      destinations: [],

      goals: [],

      rhythm: undefined,
    }),
}));
