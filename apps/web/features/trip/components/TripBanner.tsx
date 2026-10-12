import { CalendarDays, Sun, Users } from "lucide-react";

import { StatusBadge } from "@/components/core/badges/StatusBadge";
import { cn } from "@/lib/utils";
import {
  PostcardArcs,
  postcardGradient,
} from "@/features/home/components/Postcard";
import {
  displayStatus,
  formatDateRange,
  getCountdown,
  plural,
} from "@/features/home/lib/trips";
import type { TripSummary } from "@/features/home/types";

function countdownText(trip: TripSummary): string | null {
  const countdown = getCountdown(trip);
  const status = displayStatus(trip);

  if (status === "completed" || status === "cancelled") return null;

  switch (countdown.kind) {
    case "future":
      return countdown.days === 1 ? "Tomorrow" : `In ${countdown.days} days`;
    case "ongoing":
      return `Day ${countdown.day} of ${countdown.ofDays}`;
    case "today":
      return "Today";
  }
}

export function TripBanner({ trip }: { trip: TripSummary }) {
  const countdown = countdownText(trip);

  return (
    <header
      className={cn(
        "relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white sm:p-8 lg:p-10",
        postcardGradient(trip._id),
      )}
    >
      <PostcardArcs className="-right-10 -top-10 size-96" />

      <div className="relative">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={displayStatus(trip)} />
          {countdown && (
            <span className="eyebrow text-white/90">{countdown}</span>
          )}
        </div>

        <h1 className="heading-1 mt-4 max-w-3xl text-balance">{trip.title}</h1>

        {trip.description && (
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-white/90">
            {trip.description}
          </p>
        )}

        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/95">
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4" aria-hidden />
            {formatDateRange(trip.startDate, trip.endDate)}
          </li>
          <li className="flex items-center gap-2">
            <Sun className="size-4" aria-hidden />
            {plural(trip.totalDays, "day")}
          </li>
          <li className="flex items-center gap-2">
            <Users className="size-4" aria-hidden />
            {plural(trip.totalTravelers, "traveler")}
          </li>
        </ul>
      </div>
    </header>
  );
}
