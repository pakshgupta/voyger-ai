"use client";

import { Button } from "@/components/ui/button";

import { goalsMock } from "../data/goals.mock";
import { useOnboardingStore } from "../store/onboarding";

export function GoalsStep() {
  const { goals, toggleGoal, nextStep } = useOnboardingStore();

  return (
    <div>
      <h1 className="text-center text-6xl font-black">What excites you?</h1>

      <div className="mt-20 flex flex-wrap justify-center gap-5">
        {goalsMock.map((goal) => (
          <button
            key={goal.id}
            onClick={() => toggleGoal(goal.id)}
            className={`rounded-full px-8 py-4 text-lg transition ${
              goals.includes(goal.id) ? "bg-sunset-500 text-white" : "bg-white"
            }`}
          >
            {goal.title}
          </button>
        ))}
      </div>

      <div className="mt-16 text-center">
        <Button onClick={nextStep} className="rounded-full px-10">
          Continue
        </Button>
      </div>
    </div>
  );
}
