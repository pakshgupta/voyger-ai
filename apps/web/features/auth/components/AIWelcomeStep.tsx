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
        That&rsquo;s a good start. Voyager will save what you told it as your
        Travel DNA and use it for your first plans. Every trip, memory and
        reflection after this makes it more accurate.
      </p>

      <Button onClick={nextStep} className="mt-16 rounded-full px-10">
        Save and start planning
      </Button>
    </div>
  );
}
