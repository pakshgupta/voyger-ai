import { Clock3, Wallet } from "lucide-react";
import Image from "next/image";

import type { DreamDestination as DreamDestinationType } from "../types";

interface DreamDestinationProps {
  destination: DreamDestinationType;
}

export function DreamDestination({ destination }: DreamDestinationProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="grid items-center gap-20 lg:grid-cols-2">
        <div>
          <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
            Dream Destination
          </div>

          <h2 className="mt-6 text-6xl font-bold">{destination.title}</h2>

          <div className="mt-3 text-2xl text-muted-foreground">
            {destination.country}
          </div>

          <p className="mt-10 text-3xl font-light italic leading-relaxed">
            "{destination.tagline}"
          </p>

          <p className="mt-10 text-lg leading-9 text-muted-foreground">
            {destination.description}
          </p>

          <div className="mt-12 flex gap-10">
            <div>
              <Wallet className="mb-3 h-5 w-5" />

              <div className="text-2xl font-bold">
                {destination.estimatedBudget.formatted}
              </div>

              <div className="text-sm text-muted-foreground">
                Estimated Budget
              </div>
            </div>

            <div>
              <Clock3 className="mb-3 h-5 w-5" />

              <div className="text-2xl font-bold">{destination.duration}</div>

              <div className="text-sm text-muted-foreground">
                Suggested Stay
              </div>
            </div>
          </div>
        </div>

        <div className="relative h-[750px] overflow-hidden rounded-[48px]">
          <Image
            src={destination.coverImage}
            alt={destination.title}
            fill
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
