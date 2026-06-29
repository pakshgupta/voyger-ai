import Image from "next/image";

import { Badge } from "@/components/ui/badge";

import type { MemoryYearGroup } from "../types";

interface GalleryViewProps {
  years: MemoryYearGroup[];
}

export function GalleryView({ years }: GalleryViewProps) {
  const trips = years.flatMap((year) => year.trips);

  return (
    <div className="columns-1 gap-6 sm:columns-2 xl:columns-3">
      {trips.map((trip) => (
        <article
          key={trip.id}
          className="group relative mb-6 break-inside-avoid overflow-hidden rounded-[28px]"
        >
          <Image
            src={trip.coverImage}
            alt={trip.title}
            width={900}
            height={900}
            className="w-full object-cover transition duration-700 group-hover:scale-105"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />

          <div className="absolute bottom-0 left-0 right-0 translate-y-6 p-6 text-white opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <Badge className="mb-3 rounded-full bg-white/20 hover:bg-white/20">
              {trip.memoryCount} Memories
            </Badge>

            <h3 className="text-2xl font-bold">{trip.title}</h3>

            <p className="mt-1 text-sm text-white/80">
              {trip.city}, {trip.country}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
