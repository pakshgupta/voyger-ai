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
    <div className="flex items-center gap-2.5 px-3 py-3 sm:px-4">
      <div
        aria-hidden
        className={cn(
          "hidden size-8 shrink-0 place-items-center rounded-lg sm:grid [&_svg]:size-4",
          tone,
        )}
      >
        {icon}
      </div>

      <p className="leading-tight">
        <span className="block text-lg font-semibold tabular-nums text-foreground">
          {value}
        </span>
        <span className="text-xs text-ink-soft">{label}</span>
      </p>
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
  // Before the first trip is over, days planned says more than a zero.
  const daysPlanned = counted.reduce((sum, t) => sum + t.totalDays, 0);
  const days = daysTravelled > 0 ? daysTravelled : daysPlanned;

  return (
    <div className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-card">
      <StatTile
        icon={<Luggage />}
        tone="bg-ocean-50 text-ocean-700"
        value={String(counted.length)}
        label={counted.length === 1 ? "Trip" : "Trips"}
      />
      <StatTile
        icon={<Sun />}
        tone="bg-ocean-50 text-ocean-700"
        value={String(days)}
        label={daysTravelled > 0 ? "Days travelled" : "Days planned"}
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
