"use client";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { useOnboardingStore } from "../store/onboarding";

export function NameStep() {
  const {
    name,

    setName,

    nextStep,
  } = useOnboardingStore();

  return (
    <div className="text-center">
      <div className="text-sm uppercase tracking-[0.35em] text-primary">
        Let's begin
      </div>

      <h1 className="mt-8 text-6xl font-black">
        What should Voyager call you?
      </h1>

      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        className="mx-auto mt-12 h-16 max-w-xl rounded-full text-center text-xl"
      />

      <Button
        onClick={nextStep}
        disabled={!name}
        className="mt-12 rounded-full px-10"
      >
        Continue
      </Button>
    </div>
  );
}
