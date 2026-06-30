import { TimelineEventCard } from "./TimelineEventCard";

import type { TimelineEvent } from "../types";

interface TodayTimelineProps {
  events: TimelineEvent[];
}

export function TodayTimeline({ events }: TodayTimelineProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Today's Plan</h2>

        <p className="mt-2 text-muted-foreground">
          Everything planned for today, updated in real time.
        </p>
      </div>

      <div className="space-y-8">
        {events.map((event, index) => (
          <TimelineEventCard
            key={event.id}
            event={event}
            last={index === events.length - 1}
          />
        ))}
      </div>
    </section>
  );
}
