"use client";

import { Button } from "@/components/ui/button";

import { destinationsMock } from "../data/destinations.mock";
import { useOnboardingStore } from "../store/onboarding";

import { DestinationCard } from "./DestinationCard";

export function DestinationStep() {
  const { destinations, toggleDestination, nextStep } = useOnboardingStore();

  return (
    <div>
      <h1 className="text-center text-6xl font-black">Dream Destinations</h1>

      <p className="mt-6 text-center text-muted-foreground">
        Pick as many as you'd love to visit.
      </p>

      <div className="mt-20 grid gap-8 md:grid-cols-2">
        {destinationsMock.map((item) => (
          <DestinationCard
            key={item.id}
            destination={item}
            selected={destinations.includes(item.id)}
            onClick={() => toggleDestination(item.id)}
          />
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
