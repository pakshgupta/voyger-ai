"use client";

import { Heart, RefreshCw, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { PlanPicks } from "../types";

/**
 * A tray that appears once the traveler picks something, so their choices
 * are always visible and one tap from comparison. Sits above the phone nav.
 */
export function PicksBar({
  picks,
  changed,
  canRebuild,
  busy,
  onCompare,
  onRebuild,
  onClear,
}: {
  picks: PlanPicks;
  changed: boolean;
  canRebuild: boolean;
  busy: boolean;
  onCompare: () => void;
  onRebuild: () => void;
  onClear: () => void;
}) {
  const parts = [
    picks.hotelId ? "1 stay" : "",
    picks.restaurantIds.length
      ? `${picks.restaurantIds.length} ${picks.restaurantIds.length === 1 ? "restaurant" : "restaurants"}`
      : "",
    picks.placeIds.length
      ? `${picks.placeIds.length} ${picks.placeIds.length === 1 ? "place" : "places"}`
      : "",
  ].filter(Boolean);

  if (!parts.length) return null;

  const total =
    (picks.hotelId ? 1 : 0) +
    picks.restaurantIds.length +
    picks.placeIds.length;

  return (
    <div
      role="region"
      aria-label="Your picks"
      className="fixed inset-x-3 bottom-[5.5rem] z-30 md:bottom-6 md:left-1/2 md:right-auto md:w-[min(44rem,calc(100%-3rem))] md:-translate-x-1/2"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-card/95 p-3 shadow-lift backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
        <span className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <Heart
            className="size-4 shrink-0 fill-sunset-500 text-sunset-500"
            aria-hidden
          />
          <span className="whitespace-nowrap font-semibold sm:hidden">
            {total} {total === 1 ? "pick" : "picks"}
          </span>
          <span className="hidden truncate sm:inline">
            <span className="font-semibold">Your picks:</span>{" "}
            {parts.join(" · ")}
          </span>
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={onClear}
            aria-label="Clear picks"
          >
            <X />
          </Button>
          <Button size="sm" variant="outline" onClick={onCompare}>
            Compare
          </Button>
          {changed && (
            <Button
              size="sm"
              variant="accent"
              onClick={onRebuild}
              disabled={busy || !canRebuild}
            >
              <RefreshCw /> Rebuild plan
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
