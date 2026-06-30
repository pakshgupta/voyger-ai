import { Clock3, Coffee, Sunrise } from "lucide-react";

import type { Achievement } from "../types";

interface TravelBadgeProps {
  badge: Achievement;
}

const icons = {
  sun: Sunrise,

  coffee: Coffee,

  clock: Clock3,
};

export function TravelBadge({ badge }: TravelBadgeProps) {
  const Icon = icons[badge.icon as keyof typeof icons];

  return (
    <div className="rounded-[36px] bg-white p-8 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F6EEE4]">
        <Icon className="h-8 w-8 text-[#D97A54]" />
      </div>

      <h3 className="mt-8 text-2xl font-bold">{badge.title}</h3>

      <p className="mt-4 leading-8 text-muted-foreground">
        {badge.description}
      </p>

      <div className="mt-8 inline-flex rounded-full bg-[#EEF6F0] px-4 py-2 text-sm font-semibold text-green-700">
        Unlocked
      </div>
    </div>
  );
}
