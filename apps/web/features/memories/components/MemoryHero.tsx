import { Globe2, Images, Plane } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { MemoryOverviewStats } from "../types";

interface MemoryHeroProps {
  stats: MemoryOverviewStats;
}

export function MemoryHero({ stats }: MemoryHeroProps) {
  return (
    <section className="space-y-8">
      <div>
        <p className="font-script text-2xl text-ink-soft">
          Every journey becomes a story.
        </p>

        <h1 className="font-display text-5xl font-extrabold">
          Your Travel Story
        </h1>

        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
          Explore every journey you've taken, revisit unforgettable moments, and
          let Voyager help you relive your favorite adventures.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <HeroStat
          icon={<Plane className="h-5 w-5" />}
          value={stats.trips}
          label="Trips"
        />

        <HeroStat
          icon={<Images className="h-5 w-5" />}
          value={stats.memories}
          label="Memories"
        />

        <HeroStat
          icon={<Globe2 className="h-5 w-5" />}
          value={stats.countries}
          label="Countries"
        />
      </div>
    </section>
  );
}

interface HeroStatProps {
  icon: React.ReactNode;
  value: number;
  label: string;
}

function HeroStat({ icon, value, label }: HeroStatProps) {
  return (
    <Card className="rounded-3xl p-6">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        {icon}
      </div>

      <div className="text-3xl font-bold">{value}</div>

      <div className="mt-1 text-muted-foreground">{label}</div>
    </Card>
  );
}
