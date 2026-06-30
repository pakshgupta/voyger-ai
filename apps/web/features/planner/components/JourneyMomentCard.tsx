import Image from "next/image";

import type { JourneyMoment } from "../types";

interface JourneyMomentCardProps {
  moment: JourneyMoment;
}

export function JourneyMomentCard({ moment }: JourneyMomentCardProps) {
  return (
    <div className="grid gap-8 lg:grid-cols-[180px_1fr] lg:items-center">
      <div>
        <div className="text-sm uppercase tracking-[0.3em] text-[#D97A54]">
          {moment.period}
        </div>

        <div className="mt-3 text-sm text-muted-foreground">
          {moment.duration}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
        <div className="relative h-[260px] overflow-hidden rounded-[36px]">
          <Image
            src={moment.image}
            alt={moment.title}
            fill
            className="object-cover transition duration-700 hover:scale-105"
          />
        </div>

        <div className="flex flex-col justify-center">
          <h3 className="text-4xl font-bold">{moment.title}</h3>

          <p className="mt-6 text-lg leading-9 text-muted-foreground">
            {moment.description}
          </p>
        </div>
      </div>
    </div>
  );
}
