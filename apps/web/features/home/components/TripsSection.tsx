import { format, startOfDay } from "date-fns";
import { Users } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/core/badges/StatusBadge";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

import { calendarDate } from "@/lib/dates";
import { displayStatus, formatDateRange, plural } from "../lib/trips";
import type { TripSummary } from "../types";
import { postcardGradient } from "./Postcard";
import { SectionHeading } from "./SectionHeading";

const MAX_TRIPS = 6;

/**
 * A trip as a compact row: a small date tile (the trip's colour), the name,
 * and the essentials. Rows scan faster than tall cards with empty banners.
 */
function TripCard({ trip }: { trip: TripSummary }) {
  const start = calendarDate(trip.startDate);

  return (
    <Link
      href={`${ROUTES.TRIP}?id=${trip._id}`}
      className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-line bg-card p-3 outline-none transition-colors hover:border-line-strong hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div
        aria-hidden
        className={cn(
          "relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br text-white",
          postcardGradient(trip._id),
        )}
      >
        <span className="text-center leading-none">
          <span className="block text-[0.625rem] font-semibold uppercase tracking-wide opacity-85">
            {format(start, "MMM")}
          </span>
          <span className="block text-lg font-semibold tabular-nums">
            {format(start, "d")}
          </span>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[0.9375rem] font-semibold text-foreground group-hover:text-ocean-700">
          {trip.title}
        </h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-ink-soft">
          <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
          <span aria-hidden>·</span>
          <span>
            {plural(trip.totalDays, "day")}, {plural(trip.totalTravelers, "traveler")}
          </span>
        </p>
      </div>

      {trip.access === "member" && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ocean-50 px-2 py-0.5 text-xs font-semibold text-ocean-800">
          <Users className="size-3" aria-hidden /> Joined
        </span>
      )}
      <StatusBadge
        status={displayStatus(trip)}
        className="hidden shrink-0 sm:inline-flex"
      />
    </Link>
  );
}

/** Newest-relevant first: upcoming by date, then past trips most recent first. */
function sortTrips(trips: TripSummary[]): TripSummary[] {
  const today = startOfDay(new Date());
  const isOver = (t: TripSummary) => calendarDate(t.endDate) < today;
  const upcoming = trips
    .filter((t) => !isOver(t))
    .sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate));
  const past = trips
    .filter(isOver)
    .sort((a, b) => +new Date(b.startDate) - +new Date(a.startDate));

  return [...upcoming, ...past];
}

export function TripsSection({
  trips,
  title,
}: {
  /** Trips to list; the caller leaves out the featured one. */
  trips: TripSummary[];
  title: string;
}) {
  const shown = sortTrips(trips).slice(0, MAX_TRIPS);

  if (shown.length === 0) return null;

  return (
    <section className="space-y-4">
      <SectionHeading badge="Trips" title={title} />

      <ul className="grid gap-2.5 md:grid-cols-2">
        {shown.map((trip) => (
          <li key={trip._id} className="flex min-w-0">
            <TripCard trip={trip} />
          </li>
        ))}
      </ul>
    </section>
  );
}
