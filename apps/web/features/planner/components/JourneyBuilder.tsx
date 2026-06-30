import { JourneyMomentCard } from "./JourneyMomentCard";

import type { JourneyMoment } from "../types";

interface JourneyBuilderProps {
  journey: JourneyMoment[];
}

export function JourneyBuilder({ journey }: JourneyBuilderProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-32">
      <div className="max-w-3xl">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Your Day
        </div>

        <h2 className="mt-6 text-6xl font-bold">
          A journey that flows naturally.
        </h2>

        <p className="mt-8 text-xl leading-9 text-muted-foreground">
          Instead of rushing between places, Voyager designs your day around
          energy, light and atmosphere.
        </p>
      </div>

      <div className="mt-24 space-y-24">
        {journey.map((moment) => (
          <JourneyMomentCard key={moment.id} moment={moment} />
        ))}
      </div>
    </section>
  );
}
