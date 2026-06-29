import Image from "next/image";
import * as React from "react";

import { BaseCard } from "./BaseCard";

interface TimelineCardProps {
  image: string;

  alt: string;

  date: string;

  title: string;

  description: string;

  reflection?: React.ReactNode;

  reverse?: boolean;

  badge?: React.ReactNode;
}

export function TimelineCard({
  image,
  alt,
  date,
  title,
  description,
  reflection,
  reverse = false,
  badge,
}: TimelineCardProps) {
  return (
    <article
      className={`grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-center ${
        reverse ? "md:[&>*:first-child]:order-2" : ""
      }`}
    >
      <div className="relative overflow-hidden rounded-[32px]">
        <Image
          src={image}
          alt={alt}
          width={1200}
          height={900}
          className="h-full max-h-[30rem] w-full object-cover"
        />

        {badge && <div className="absolute left-5 top-5">{badge}</div>}
      </div>

      <BaseCard variant="paper" className={reverse ? "md:order-1" : ""}>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {date}
        </div>

        <h3 className="mt-2 text-3xl font-bold">{title}</h3>

        <p className="mt-6 leading-8 text-muted-foreground">{description}</p>

        {reflection && <div className="mt-8">{reflection}</div>}
      </BaseCard>
    </article>
  );
}
