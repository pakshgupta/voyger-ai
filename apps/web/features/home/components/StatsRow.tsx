import { BookHeart, Luggage, Sun } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { MemorySummary, TripSummary } from "../types";

interface TileProps {
  icon: ReactNode;
  tone: string;
  value: string;
  label: string;
}

function StatTile({ icon, tone, value, label }: TileProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:gap-3.5">
      <div
        aria-hidden
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-lg sm:size-10 [&_svg]:size-[1.125rem]",
          tone,
        )}
      >
        {icon}
      </div>

      <div>
        <p className="font-display text-2xl font-bold leading-none tracking-tight text-foreground tabular-nums">
          {value}
        </p>

        <p className="mt-1 text-[0.8125rem] leading-tight text-ink-soft">{label}</p>
      </div>
    </div>
  );
}

interface StatsRowProps {
  trips: TripSummary[];
  /** `undefined` while memories are still loading or failed. */
  memories?: MemorySummary[];
}

const DONE = new Set(["completed", "archived"]);

export function StatsRow({ trips, memories }: StatsRowProps) {
  const counted = trips.filter((t) => t.status !== "cancelled");
  const daysTravelled = counted
    .filter((t) => DONE.has(t.status))
    .reduce((sum, t) => sum + t.totalDays, 0);

  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4">
      <StatTile
        icon={<Luggage />}
        tone="bg-ocean-50 text-ocean-700"
        value={String(counted.length)}
        label={counted.length === 1 ? "Trip" : "Trips"}
      />
      <StatTile
        icon={<Sun />}
        tone="bg-ocean-50 text-ocean-700"
        value={String(daysTravelled)}
        label="Days travelled"
      />
      <StatTile
        icon={<BookHeart />}
        tone="bg-ocean-50 text-ocean-700"
        value={memories ? String(memories.length) : "–"}
        label={memories?.length === 1 ? "Memory saved" : "Memories saved"}
      />
    </div>
  );
}
