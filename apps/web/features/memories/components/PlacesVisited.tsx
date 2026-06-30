import { MapPin } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import type { MemoryBookPlace } from "../types";

interface PlacesVisitedProps {
  places: MemoryBookPlace[];
}

export function PlacesVisited({ places }: PlacesVisitedProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Places Visited</h2>

        <p className="mt-2 text-muted-foreground">
          Every stop added something to this journey.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
        {places.map((place) => (
          <Card key={place.id} className="overflow-hidden rounded-[28px]">
            <div className="relative h-60">
              <Image
                src={place.image}
                alt={place.name}
                fill
                className="object-cover"
              />
            </div>

            <div className="space-y-4 p-6">
              <Badge className="rounded-full">{place.category}</Badge>

              <h3 className="text-2xl font-bold">{place.name}</h3>

              <p className="leading-7 text-muted-foreground">
                {place.description}
              </p>

              <div className="flex items-center gap-2 text-primary">
                <MapPin className="h-4 w-4" />

                <span className="text-sm">{place.name}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
