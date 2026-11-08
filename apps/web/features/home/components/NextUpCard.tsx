import { CalendarDays, ListChecks, MapPin, Sun, Users } from "lucide-react";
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
          "font-display font-bold leading-none tracking-tight tabular-nums",
          text.big.length > 3 ? "text-4xl" : "text-6xl",
        )}
      >
        {text.big}
      </p>
      <p className="mt-2 text-sm font-medium text-white/80">{text.small}</p>
    </div>
  );
}

export function NextUpCard({ trip }: { trip: TripSummary }) {
  const countdown = getCountdown(trip);
  const status = displayStatus(trip);
  const travelingNow = status === "traveling";

  return (
    <article className="grid overflow-hidden rounded-2xl border border-line bg-card shadow-soft lg:grid-cols-[1fr_15rem]">
      <div className="flex flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={status} />
          <span className="text-sm font-semibold text-ink-soft">
            {countdownLabel(countdown)}
          </span>
        </div>

        <h2 className="heading-2 mt-2.5 text-foreground">{trip.title}</h2>
        {trip.destination && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
            <MapPin className="size-4 text-ink-mute" aria-hidden />
            {trip.destination}
          </p>
        )}

        {trip.description && (
          <p className="mt-3 line-clamp-2 max-w-xl text-[0.9375rem] leading-relaxed text-ink-soft">
            {trip.description}
          </p>
        )}

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-ink-soft">
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 text-ink-mute" aria-hidden />
            {formatDateRange(trip.startDate, trip.endDate)}
          </li>
          <li className="flex items-center gap-2">
            <Sun className="size-4 text-ink-mute" aria-hidden />
            {plural(trip.totalDays, "day")}
          </li>
          <li className="flex items-center gap-2">
            <Users className="size-4 text-ink-mute" aria-hidden />
            {plural(trip.totalTravelers, "traveler")}
          </li>
          {trip.totalActivities > 0 && (
            <li className="flex items-center gap-2">
              <ListChecks className="size-4 text-ink-mute" aria-hidden />
              {plural(trip.totalActivities, "activity", "activities")}
            </li>
          )}
        </ul>

        <div className="mt-5 flex flex-wrap gap-3 lg:mt-auto lg:pt-5">
          <Button asChild size="sm">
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
          "relative hidden items-end overflow-hidden bg-gradient-to-br p-6 text-white lg:flex",
          postcardGradient(trip._id),
        )}
      >
        <PostcardArcs className="-right-6 -top-6 size-72" />
        <Numeral countdown={countdown} />
      </div>
    </article>
  );
}
