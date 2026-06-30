import Image from "next/image";

import type { PassportHero as PassportHeroData } from "../types";

interface Props {
  hero: PassportHeroData;
}

export function PassportHero({ hero }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="grid items-center gap-16 lg:grid-cols-[220px_1fr]">
        <div className="relative h-56 w-56 overflow-hidden rounded-full ring-8 ring-white shadow-2xl">
          <Image
            src={hero.avatar}
            alt={hero.name}
            fill
            className="object-cover"
          />
        </div>

        <div>
          <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
            Digital Passport
          </div>

          <h1 className="mt-6 text-7xl font-black">{hero.name}</h1>

          <div className="mt-5 text-2xl text-muted-foreground">
            {hero.username}
          </div>

          <p className="mt-8 max-w-3xl text-xl leading-9 text-muted-foreground">
            {hero.bio}
          </p>

          <div className="mt-12 flex flex-wrap gap-10">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Passport
              </div>

              <div className="mt-2 text-xl font-bold">
                {hero.passportNumber}
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Member Since
              </div>

              <div className="mt-2 text-xl font-bold">{hero.memberSince}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
