import { CalendarDays, ListChecks, Sun, Users } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/core/badges/StatusBadge";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

import {
  displayStatus,
  formatDateRange,
  getCountdown,
  plural,
  type Countdown,
} from "../lib/trips";
import type { TripSummary } from "../types";
import { PostcardArcs, postcardGradient } from "./Postcard";

function countdownLabel(countdown: Countdown): string {
  switch (countdown.kind) {
    case "future":
      return countdown.days === 1
        ? "Tomorrow"
        : `In ${countdown.days} days`;
    case "ongoing":
      return `Day ${countdown.day} of ${countdown.ofDays}`;
    case "today":
      return "Today";
  }
}

/** The big number on the postcard. */
function Numeral({ countdown }: { countdown: Countdown }) {
  const text =
    countdown.kind === "future"
      ? { big: String(countdown.days), small: countdown.days === 1 ? "day to go" : "days to go" }
      : countdown.kind === "ongoing"
        ? { big: String(countdown.day), small: `of ${countdown.ofDays} days` }
        : { big: "Today", small: "your trip begins" };

  return (
    <div className="relative">
      <p
        className={cn(
          "font-display font-medium leading-none tracking-tight",
          text.big.length > 3 ? "text-6xl" : "text-8xl",
        )}
      >
        {text.big}
      </p>
      <p className="mt-2 text-lg font-medium text-white/90">{text.small}</p>
    </div>
  );
}

export function NextUpCard({ trip }: { trip: TripSummary }) {
  const countdown = getCountdown(trip);
  const status = displayStatus(trip);
  const travelingNow = status === "traveling";

  return (
    <article className="grid overflow-hidden rounded-3xl border border-line bg-card shadow-card lg:grid-cols-[1.25fr_1fr]">
      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={status} />
          <span className="eyebrow text-lagoon-700">
            {countdownLabel(countdown)}
          </span>
        </div>

        <h2 className="heading-1 mt-4 text-foreground">{trip.title}</h2>

        {trip.description && (
          <p className="lead mt-3 line-clamp-2">{trip.description}</p>
        )}

        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-soft">
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 text-ocean-600" aria-hidden />
            {formatDateRange(trip.startDate, trip.endDate)}
          </li>
          <li className="flex items-center gap-2">
            <Sun className="size-4 text-sunset-700" aria-hidden />
            {plural(trip.totalDays, "day")}
          </li>
          <li className="flex items-center gap-2">
            <Users className="size-4 text-lagoon-600" aria-hidden />
            {plural(trip.totalTravelers, "traveler")}
          </li>
          {trip.totalActivities > 0 && (
            <li className="flex items-center gap-2">
              <ListChecks className="size-4 text-gold-700" aria-hidden />
              {plural(trip.totalActivities, "activity", "activities")}
            </li>
          )}
        </ul>

        <div className="mt-8 flex flex-wrap gap-3 lg:mt-auto lg:pt-8">
          <Button asChild size="lg">
            <Link
              href={
                travelingNow ? ROUTES.TODAY : `${ROUTES.TRIP}?id=${trip._id}`
              }
            >
              {travelingNow ? "Open today" : "Open trip"}
            </Link>
          </Button>
        </div>
      </div>

      <div
        aria-hidden
        className={cn(
          "relative flex min-h-52 items-end overflow-hidden bg-gradient-to-br p-8 text-white lg:min-h-0 lg:p-10",
          postcardGradient(trip._id),
        )}
      >
        <PostcardArcs className="-right-6 -top-6 size-72" />
        <Numeral countdown={countdown} />
      </div>
    </article>
  );
}
