import Image from "next/image";

import type { Experience } from "../types";

interface ExperienceCardProps {
  experience: Experience;
}

export function ExperienceCard({ experience }: ExperienceCardProps) {
  return (
    <div className="group">
      <div className="relative h-[420px] overflow-hidden rounded-[40px]">
        <Image
          src={experience.image}
          alt={experience.title}
          fill
          className="object-cover transition duration-700 group-hover:scale-105"
        />
      </div>

      <h3 className="mt-6 text-3xl font-bold">{experience.title}</h3>

      <p className="mt-3 text-muted-foreground">{experience.subtitle}</p>
    </div>
  );
}
