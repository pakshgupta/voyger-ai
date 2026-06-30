import Image from "next/image";

import type { DestinationPreference } from "../types";

interface Props {
  destination: DestinationPreference;
}

export function DestinationCard({ destination }: Props) {
  return (
    <div className="group">
      <div className="relative h-[500px] overflow-hidden rounded-[40px]">
        <Image
          src={destination.image}
          alt={destination.title}
          fill
          className="object-cover transition duration-700 group-hover:scale-105"
        />
      </div>

      <h3 className="mt-6 text-3xl font-bold">{destination.title}</h3>

      <p className="mt-4 text-lg leading-8 text-muted-foreground">
        {destination.description}
      </p>
    </div>
  );
}
