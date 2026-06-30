import { DNATraitItem } from "./DNATraitItem";

import type { DNATrait } from "../types";

interface Props {
  traits: DNATrait[];
}

export function DNATraits({ traits }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-32">
      <div className="max-w-3xl">
        <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
          Personality
        </div>

        <h2 className="mt-6 text-6xl font-bold">
          The way you naturally travel.
        </h2>
      </div>

      <div className="mt-24 space-y-24">
        {traits.map((trait) => (
          <DNATraitItem
            key={trait.id}
            title={trait.title}
            percentage={trait.percentage}
            description={trait.description}
            color={trait.color}
          />
        ))}
      </div>
    </section>
  );
}
