import Image from "next/image";

import type { StayRecommendation } from "../types";

interface Props {
  stay: StayRecommendation;
}

export function StayHero({ stay }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-32">
      <div className="grid lg:grid-cols-2 items-center gap-20">
        <div className="relative h-[700px] rounded-[56px] overflow-hidden">
          <Image
            fill
            src={stay.image}
            alt={stay.name}
            className="object-cover"
          />
        </div>

        <div>
          <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
            Stay
          </div>

          <h2 className="mt-6 text-6xl font-bold">{stay.name}</h2>

          <div className="mt-5 text-2xl text-muted-foreground">
            ★★★★★ {stay.rating}
          </div>

          <p className="mt-10 text-xl leading-10">{stay.description}</p>

          <div className="mt-12 text-lg">{stay.nights} peaceful nights.</div>
        </div>
      </div>
    </section>
  );
}
