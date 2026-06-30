import Image from "next/image";

import { Badge } from "@/components/ui/badge";

import type { MemoryBook } from "../types";

interface Props {
  trip: MemoryBook;
}

export function MemoryBookHero({ trip }: Props) {
  return (
    <section className="relative overflow-hidden rounded-[36px]">
      <div className="relative h-[520px]">
        <Image
          src={trip.coverImage}
          alt={trip.title}
          fill
          priority
          className="object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        <div className="absolute bottom-0 left-0 p-10 text-white">
          <Badge className="rounded-full bg-white/20 backdrop-blur">
            {trip.country}
          </Badge>

          <h1 className="mt-5 text-6xl font-bold">{trip.title}</h1>

          <p className="mt-3 text-lg text-white/80">
            {trip.startDate} — {trip.endDate}
          </p>
        </div>
      </div>
    </section>
  );
}
