import { Camera, Globe2, Plane, Route } from "lucide-react";

import type { PassportStat } from "../types";

interface PassportStatsProps {
  stats: PassportStat[];
}

const icons = {
  globe: Globe2,
  plane: Plane,
  camera: Camera,
  route: Route,
};

export function PassportStats({ stats }: PassportStatsProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-14">
      <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = icons[item.icon as keyof typeof icons];

          return (
            <div
              key={item.label}
              className="rounded-[36px] bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <Icon className="h-8 w-8 text-sunset-700" />

              <div className="mt-8 text-5xl font-black">{item.value}</div>

              <div className="mt-3 text-muted-foreground">{item.label}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
