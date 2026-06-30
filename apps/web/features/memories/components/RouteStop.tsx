import Image from "next/image";

import type { MemoryRouteStop } from "../types";

interface RouteStopProps {
  stop: MemoryRouteStop;

  last: boolean;
}

export function RouteStop({ stop, last }: RouteStopProps) {
  return (
    <div className="relative flex gap-5">
      <div className="flex flex-col items-center">
        <div className="h-4 w-4 rounded-full bg-primary" />

        {!last && <div className="mt-2 h-24 w-[2px] bg-border" />}
      </div>

      <div className="flex-1 rounded-[24px] border bg-card p-5">
        <div className="flex gap-5">
          <Image
            src={stop.image}
            alt={stop.title}
            width={90}
            height={90}
            className="rounded-2xl object-cover"
          />

          <div>
            <h3 className="text-xl font-bold">{stop.title}</h3>

            <p className="text-muted-foreground">{stop.subtitle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
