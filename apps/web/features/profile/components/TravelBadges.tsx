import { TravelBadge } from "./TravelBadge";

import type { Achievement } from "../types";

interface TravelBadgesProps {
  achievements: Achievement[];
}

export function TravelBadges({ achievements }: TravelBadgesProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="mb-16">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Travel Badges
        </div>

        <h2 className="mt-5 text-6xl font-bold">Moments you've earned.</h2>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {achievements.map((badge) => (
          <TravelBadge key={badge.id} badge={badge} />
        ))}
      </div>
    </section>
  );
}
