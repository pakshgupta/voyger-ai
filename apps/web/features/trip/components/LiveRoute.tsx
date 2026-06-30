import { Navigation } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { TimelineEvent } from "../types";

interface Props {
  events: TimelineEvent[];
}

export function LiveRoute({ events }: Props) {
  const completed = events.filter((event) => event.completed).length;

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Live Route</h2>

        <p className="mt-2 text-muted-foreground">Follow today's journey.</p>
      </div>

      <Card className="flex min-h-[520px] flex-col items-center justify-center rounded-[32px] border-dashed">
        <Navigation className="h-20 w-20 text-primary" />

        <h3 className="mt-8 text-3xl font-bold">Interactive Map</h3>

        <p className="mt-5 max-w-md text-center leading-8 text-muted-foreground">
          {completed} of {events.length} stops completed. This section will
          render the live Mapbox route later without changing the UI.
        </p>
      </Card>
    </section>
  );
}
