import { EvolutionNode } from "./EvolutionNode";

import type { DNAEvolutionStep } from "../types";

interface TravelEvolutionProps {
  evolution: DNAEvolutionStep[];
}

export function TravelEvolution({ evolution }: TravelEvolutionProps) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-32">
      <div className="mb-20">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Evolution
        </div>

        <h2 className="mt-6 text-6xl font-bold">
          Your travel story keeps evolving.
        </h2>

        <p className="mt-8 max-w-3xl text-xl leading-9 text-muted-foreground">
          Voyager doesn't just remember where you've been. It learns how your
          relationship with travel changes over time.
        </p>
      </div>

      <div className="space-y-6">
        {evolution.map((step, index) => (
          <EvolutionNode
            key={step.id}
            step={step}
            last={index === evolution.length - 1}
          />
        ))}
      </div>
    </section>
  );
}
