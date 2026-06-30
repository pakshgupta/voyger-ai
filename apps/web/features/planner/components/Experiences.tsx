import { ExperienceCard } from "./ExperienceCard";

import type { Experience } from "../types";

interface ExperiencesProps {
  experiences: Experience[];
}

export function Experiences({ experiences }: ExperiencesProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-28">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
            Experiences
          </div>

          <h2 className="mt-5 text-6xl font-bold">
            Moments worth remembering.
          </h2>
        </div>
      </div>

      <div className="mt-20 grid gap-10 lg:grid-cols-3">
        {experiences.map((experience) => (
          <ExperienceCard key={experience.id} experience={experience} />
        ))}
      </div>
    </section>
  );
}
