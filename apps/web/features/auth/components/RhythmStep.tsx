"use client";

import { Button } from "@/components/ui/button";

import { useOnboardingStore } from "../store/onboarding";

const options = ["slow", "balanced", "fast"] as const;

export function RhythmStep() {
  const {
    rhythm,

    setRhythm,

    nextStep,
  } = useOnboardingStore();

  return (
    <div className="text-center">
      <h2 className="text-6xl font-black">What's your travel rhythm?</h2>

      <div className="mt-20 space-y-5">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => setRhythm(option)}
            className={`block w-full rounded-[28px] border p-8 text-2xl capitalize ${
              rhythm === option ? "border-[#D97A54] bg-[#F8F1E8]" : "bg-white"
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      <Button
        onClick={nextStep}
        disabled={!rhythm}
        className="mt-14 rounded-full px-10"
      >
        Continue
      </Button>
    </div>
  );
}
