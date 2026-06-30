"use client";

import { Button } from "@/components/ui/button";

import { personalityMock } from "../data/personality.mock";
import { useOnboardingStore } from "../store/onboarding";

export function PersonalityStep() {
  const {
    personality,

    togglePersonality,

    nextStep,
  } = useOnboardingStore();

  return (
    <div>
      <h2 className="text-center text-6xl font-black">
        How do you love to travel?
      </h2>

      <div className="mt-20 grid gap-8 md:grid-cols-2">
        {personalityMock.map((item) => (
          <button
            key={item.id}
            onClick={() => togglePersonality(item.id)}
            className={`rounded-[32px] border p-10 text-left transition ${
              personality.includes(item.id)
                ? "border-[#D97A54] bg-[#F8F1E8]"
                : "bg-white"
            }`}
          >
            <div className="text-3xl font-bold">{item.title}</div>

            <p className="mt-5 text-muted-foreground">{item.description}</p>
          </button>
        ))}
      </div>

      <div className="mt-14 text-center">
        <Button onClick={nextStep} className="rounded-full px-10">
          Continue
        </Button>
      </div>
    </div>
  );
}
