import type { InspirationDestination } from "../types";
import { DestinationCard } from "./DestinationCard";

export function DestinationGrid({
  destinations,
}: {
  destinations: InspirationDestination[];
}) {
  return (
    <section className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-blue-600">
            Inspired For You
          </p>

          <h2 className="mt-3 text-4xl font-bold tracking-tight">
            Places you'll probably
            <br />
            fall in love with.
          </h2>

          <p className="mt-4 max-w-2xl text-muted-foreground">
            These recommendations are generated from your previous journeys,
            favorite travel styles, memories, budget, and the places where you
            spent the happiest moments.
          </p>
        </div>
      </div>

      <div className="grid gap-7 lg:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard key={destination.id} destination={destination} />
        ))}
      </div>
    </section>
  );
}
