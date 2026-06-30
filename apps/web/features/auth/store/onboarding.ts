"use client";

import { create } from "zustand";

import { OnboardingState, OnboardingStep, TravelRhythm } from "../types";

const steps: OnboardingStep[] = [
  "name",
  "personality",
  "rhythm",
  "destinations",
  "goals",
  "welcome",
  "loading",
];

interface Store extends OnboardingState {
  step: OnboardingStep;

  setName: (name: string) => void;

  togglePersonality: (id: string) => void;

  toggleDestination: (id: string) => void;

  toggleGoal: (id: string) => void;

  setRhythm: (rhythm: TravelRhythm) => void;

  nextStep: () => void;

  previousStep: () => void;

  reset: () => void;
}

const initialState: OnboardingState = {
  name: "",

  personality: [],

  destinations: [],

  goals: [],

  rhythm: undefined,
};

export const useOnboardingStore = create<Store>((set, get) => ({
  ...initialState,

  step: "name",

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

  nextStep: () => {
    const current = steps.indexOf(get().step);

    if (current < steps.length - 1) {
      set({
        step: steps[current + 1],
      });
    }
  },

  previousStep: () => {
    const current = steps.indexOf(get().step);

    if (current > 0) {
      set({
        step: steps[current - 1],
      });
    }
  },

  reset: () =>
    set({
      ...initialState,

      step: "name",
    }),
}));
