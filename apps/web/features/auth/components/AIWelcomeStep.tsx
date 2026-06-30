"use client";

import { Button } from "@/components/ui/button";

import { useOnboardingStore } from "../store/onboarding";

export function AIWelcomeStep() {
  const { name, nextStep } = useOnboardingStore();

  return (
    <div className="text-center">
      <div className="text-sm uppercase tracking-[0.35em] text-primary">
        Voyager AI
      </div>

      <h1 className="mt-8 text-6xl font-black">Hello {name}.</h1>

      <p className="mx-auto mt-10 max-w-2xl text-xl leading-10 text-muted-foreground">
        I've already started understanding how you love to travel. Together
        we'll build journeys that feel uniquely yours.
      </p>

      <Button onClick={nextStep} className="mt-16 rounded-full px-10">
        Create My Travel DNA
      </Button>
    </div>
  );
}
