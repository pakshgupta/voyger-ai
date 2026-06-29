import type { MemoryYearGroup } from "../types";

import { TripCard } from "./TripCard";

interface YearSectionProps {
  year: MemoryYearGroup;
}

export function YearSection({ year }: YearSectionProps) {
  return (
    <section className="space-y-8">
      <div className="sticky top-20 z-10 flex items-center gap-5 bg-background/80 py-2 backdrop-blur">
        <h2 className="text-4xl font-black tracking-tight">{year.year}</h2>

        <div className="h-px flex-1 bg-border" />

        <span className="text-sm text-muted-foreground">
          {year.trips.length} trips
        </span>
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        {year.trips.map((trip) => (
          <TripCard key={trip.id} trip={trip} />
        ))}
      </div>
    </section>
  );
}
