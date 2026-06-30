import { Camera, MapPin, Route, Utensils } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { MemoryBook } from "../types";

interface Props {
  trip: MemoryBook;
}

export function TripOverview({ trip }: Props) {
  const items = [
    {
      label: "Memories",
      value: trip.memoryCount,
      icon: Camera,
    },
    {
      label: "Places",
      value: trip.placeCount,
      icon: MapPin,
    },
    {
      label: "Restaurants",
      value: trip.restaurantCount,
      icon: Utensils,
    },
    {
      label: "Distance",
      value: trip.distance,
      icon: Route,
    },
  ];

  return (
    <section className="grid gap-4 md:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.label} className="rounded-[28px] p-6">
            <Icon className="h-6 w-6 text-primary" />

            <div className="mt-5 text-4xl font-bold">{item.value}</div>

            <div className="mt-1 text-sm text-muted-foreground">
              {item.label}
            </div>
          </Card>
        );
      })}
    </section>
  );
}
