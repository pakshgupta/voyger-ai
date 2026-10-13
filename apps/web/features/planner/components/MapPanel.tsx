"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { isPicked, located, type Venue } from "../lib/picks";
import type { PlanPicks } from "../types";
import { TripMap, type MapPoint } from "./TripMap";

type Filter = "all" | Venue["kind"];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "hotel", label: "Stays" },
  { key: "restaurant", label: "Food" },
  { key: "place", label: "Sights" },
];

const LEGEND = [
  { label: "Stay", dot: "bg-ocean-700" },
  { label: "Food", dot: "bg-sunset-600" },
  { label: "Sight", dot: "bg-lagoon-600" },
];

/**
 * Every option on one map, so the traveler can see what is close to what
 * (and to their hotel) before picking. Voyager's choices and the traveler's
 * picks are drawn larger, with a coloured ring.
 */
export function MapPanel({
  venues,
  picks,
  voyager,
  days,
}: {
  venues: Venue[];
  picks: PlanPicks;
  voyager: PlanPicks;
  days: Map<string, number[]>;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [chosenOnly, setChosenOnly] = useState(false);

  const onMap = venues.filter(located);
  const missing = venues.length - onMap.length;

  const points: MapPoint[] = onMap
    .filter((v) => filter === "all" || v.kind === filter)
    .map((venue) => {
      const mine = isPicked(picks, venue.kind, venue.id);
      const voyagers = isPicked(voyager, venue.kind, venue.id);
      const inPlan = days.get(venue.id);

      return {
        id: venue.id,
        latitude: venue.latitude,
        longitude: venue.longitude,
        kind: venue.kind,
        name: venue.name,
        emphasis: mine
          ? ("picked" as const)
          : voyagers
            ? ("voyager" as const)
            : undefined,
        detail: [
          mine ? "Your pick" : voyagers ? "Voyager's pick" : "",
          inPlan?.length ? `In plan · Day ${inPlan.join(", ")}` : "",
          venue.rating ? `★ ${venue.rating.toFixed(1)}` : "",
        ]
          .filter(Boolean)
          .join(" · "),
      };
    })
    .filter((point) => !chosenOnly || point.emphasis);

  if (!onMap.length) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-6 text-ink-soft">
        We couldn&rsquo;t place these options on a map.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Show on map"
          className="flex flex-wrap gap-1.5"
        >
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm font-semibold outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                filter === key
                  ? "border-ocean-700 bg-ocean-700 text-white"
                  : "border-line-strong text-ink-soft hover:bg-paper-deep hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={chosenOnly}
            onChange={(e) => setChosenOnly(e.target.checked)}
            className="size-4 accent-ocean-700"
          />
          Only Voyager&rsquo;s and your picks
        </label>
      </div>

      {points.length ? (
        <TripMap
          points={points}
          label={`Map of ${points.length} trip options`}
          className="h-80 sm:h-[28rem]"
        />
      ) : (
        <p className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-6 text-ink-soft">
          Nothing to show with these filters.
        </p>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
        {LEGEND.map(({ label, dot }) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn("size-3 rounded-full", dot)} />
            {label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-3 rounded-full bg-paper-deep ring-[3px] ring-sunset-200"
          />
          Voyager&rsquo;s pick
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-3 rounded-full bg-paper-deep ring-[3px] ring-ocean-300"
          />
          Your pick
        </span>
      </div>
      {missing > 0 && (
        <p className="caption">
          {missing} {missing === 1 ? "option isn't" : "options aren't"} on the
          map because we couldn&rsquo;t find {missing === 1 ? "its" : "their"}{" "}
          location.
        </p>
      )}
    </div>
  );
}
