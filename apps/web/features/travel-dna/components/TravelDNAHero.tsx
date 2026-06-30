import Image from "next/image";

import type { DNAHero } from "../types";

interface Props {
  hero: DNAHero;
}

export function TravelDNAHero({ hero }: Props) {
  return (
    <section className="relative h-[90vh] overflow-hidden">
      <Image
        src={hero.image}
        alt={hero.title}
        fill
        priority
        className="object-cover"
      />

      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/40 to-[#FAF7F2]" />

      <div className="absolute inset-0 flex items-center">
        <div className="mx-auto max-w-7xl px-6 text-white">
          <div className="uppercase tracking-[0.45em] text-sm">
            AI Personality
          </div>

          <h1 className="mt-8 max-w-4xl text-7xl font-bold leading-[1.05] lg:text-8xl">
            {hero.title}
          </h1>

          <p className="mt-10 max-w-2xl text-2xl leading-[1.8] text-white/90">
            {hero.subtitle}
          </p>
        </div>
      </div>
    </section>
  );
}
