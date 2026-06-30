import { MapPinned } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { MemoryRouteStop } from "../types";

import { RouteStop } from "./RouteStop";

interface JourneyRouteProps {
  route: MemoryRouteStop[];
}

export function JourneyRoute({ route }: JourneyRouteProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Journey Route</h2>

        <p className="mt-2 text-muted-foreground">
          Follow every step of your trip.
        </p>
      </div>

      <div className="grid gap-8 xl:grid-cols-[420px_1fr]">
        <div className="space-y-8">
          {route.map((stop, index) => (
            <RouteStop
              key={stop.id}
              stop={stop}
              last={index === route.length - 1}
            />
          ))}
        </div>

        <Card className="flex min-h-[700px] items-center justify-center rounded-[32px] border-dashed">
          <div className="text-center">
            <MapPinned className="mx-auto h-20 w-20 text-primary" />

            <h3 className="mt-8 text-3xl font-bold">Interactive Route Map</h3>

            <p className="mx-auto mt-4 max-w-md leading-8 text-muted-foreground">
              Your journey will be visualized here using Mapbox with connected
              routes, visited places and AI highlights.
            </p>
          </div>
        </Card>
      </div>
    </section>
  );
}
