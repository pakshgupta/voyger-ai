import { DestinationCard } from "./DestinationCard";

import type { DestinationPreference } from "../types";

interface Props {
  destinations: DestinationPreference[];
}

export function PreferredDestinations({ destinations }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-32">
      <div className="mb-20">
        <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
          Destinations
        </div>

        <h2 className="mt-5 text-6xl font-bold">
          Places written into your DNA.
        </h2>
      </div>

      <div className="grid gap-10 lg:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard key={destination.id} destination={destination} />
        ))}
      </div>
    </section>
  );
}
