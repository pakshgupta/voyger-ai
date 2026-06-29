import { YearSection } from "./YearSection";

import type { MemoryYearGroup } from "../types";

interface TripTimelineProps {
  years: MemoryYearGroup[];
}

export function TripTimeline({ years }: TripTimelineProps) {
  return (
    <div className="space-y-14">
      {years.map((year) => (
        <YearSection key={year.year} year={year} />
      ))}
    </div>
  );
}
