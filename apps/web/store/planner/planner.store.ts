import { create } from "zustand";

interface PlannerState {
  currentStep: number;

  isGenerating: boolean;

  selectedDestination: string | null;

  nextStep: () => void;

  previousStep: () => void;

  setStep: (step: number) => void;

  setGenerating: (value: boolean) => void;

  setDestination: (destination: string) => void;

  reset: () => void;
}

export const usePlannerStore = create<PlannerState>((set) => ({
  currentStep: 1,

  isGenerating: false,

  selectedDestination: null,

  nextStep: () =>
    set((state) => ({
      currentStep: state.currentStep + 1,
    })),

  previousStep: () =>
    set((state) => ({
      currentStep: Math.max(1, state.currentStep - 1),
    })),

  setStep: (step) =>
    set({
      currentStep: step,
    }),

  setGenerating: (value) =>
    set({
      isGenerating: value,
    }),

  setDestination: (destination) =>
    set({
      selectedDestination: destination,
    }),

  reset: () =>
    set({
      currentStep: 1,

      isGenerating: false,

      selectedDestination: null,
    }),
}));
