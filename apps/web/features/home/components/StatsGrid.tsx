import { CalendarDays, Camera, Globe2, Route } from "lucide-react";

import type { TravelStat } from "../types";

interface StatsGridProps {
  stats: TravelStat[];
}

const icons = {
  globe: Globe2,
  camera: Camera,
  route: Route,
  calendar: CalendarDays,
};

export function StatsGrid({ stats }: StatsGridProps) {
  return (
    <section>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-blue-600">
          Your Travel Story
        </p>

        <h2 className="mt-3 text-4xl font-bold">
          Every journey becomes
          <br />
          part of your story.
        </h2>

        <p className="mt-4 max-w-2xl text-muted-foreground">
          Voyager quietly keeps track of every country, memory, adventure and
          experience you've collected over time.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>
    </section>
  );
}

function StatCard({ stat }: { stat: TravelStat }) {
  const Icon = icons[stat.icon as keyof typeof icons];

  return (
    <div className="group rounded-[28px] border bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#2563EB]">
        <Icon className="h-7 w-7" />
      </div>

      <div className="mt-8 text-4xl font-bold">{stat.value}</div>

      <div className="mt-2 text-lg font-semibold">{stat.label}</div>

      <div className="mt-4 text-sm text-muted-foreground">{stat.helper}</div>
    </div>
  );
}
