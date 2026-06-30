import { CalendarDays, MapPin } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";

import type { TripResponse } from "../types";

interface TripHeroProps {
  trip: TripResponse;
}

export function TripHero({ trip }: TripHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-[36px]">
      <div className="relative h-[500px]">
        <Image
          src={trip.coverImage}
          alt={trip.title}
          fill
          priority
          className="object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        <div className="absolute bottom-0 left-0 p-10 text-white">
          <Badge className="rounded-full bg-white/20 backdrop-blur">
            Day {trip.currentDay} of {trip.totalDays}
          </Badge>

          <h1 className="mt-5 text-6xl font-bold">{trip.title}</h1>

          <div className="mt-4 flex flex-wrap gap-5 text-lg">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              {trip.city}, {trip.country}
            </div>

            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Live Journey
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
