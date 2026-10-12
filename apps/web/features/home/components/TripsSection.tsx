import { startOfDay } from "date-fns";
import Link from "next/link";

import { StatusBadge } from "@/components/core/badges/StatusBadge";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

import { calendarDate } from "@/lib/dates";
import { displayStatus, formatDateRange, plural } from "../lib/trips";
import type { TripSummary } from "../types";
import { PostcardArcs, postcardGradient } from "./Postcard";
import { SectionHeading } from "./SectionHeading";

const MAX_TRIPS = 6;

function TripCard({ trip }: { trip: TripSummary }) {
  return (
    <Link
      href={`${ROUTES.TRIP}?id=${trip._id}`}
      className="group flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card outline-none transition-[transform,box-shadow] duration-300 ease-out-soft hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div
        aria-hidden
        className={cn(
          "relative h-14 overflow-hidden bg-gradient-to-br sm:h-20",
          postcardGradient(trip._id),
        )}
      >
        <PostcardArcs className="-right-4 -top-8 size-48" />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <StatusBadge status={displayStatus(trip)} className="self-start" />

        <h3 className="heading-3 mt-3 line-clamp-2 text-foreground group-hover:text-ocean-700">
          {trip.title}
        </h3>

        <p className="mt-1 text-sm text-ink-soft">
          {formatDateRange(trip.startDate, trip.endDate)}
        </p>

        <p className="caption mt-auto pt-4">
          {plural(trip.totalDays, "day")} ·{" "}
          {plural(trip.totalTravelers, "traveler")}
        </p>
      </div>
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
    <section className="space-y-6">
      <SectionHeading badge="Trips" title={title} />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((trip) => (
          <li key={trip._id} className="flex">
            <TripCard trip={trip} />
          </li>
        ))}
      </ul>
    </section>
  );
}
