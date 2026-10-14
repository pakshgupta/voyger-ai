"use client";

import { format } from "date-fns";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { AppShell } from "@/components/app-shell";
import { ErrorState } from "@/components/core/ErrorState";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useDashboardMemories, useDashboardTrips } from "@/queries/dashboard";
import { useProfile } from "@/queries/profile";

import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { MemoriesSection } from "./components/MemoriesSection";
import { NextUpCard } from "./components/NextUpCard";
import { StatsRow } from "./components/StatsRow";
import { TripsSection } from "./components/TripsSection";
import { WelcomeCard } from "./components/WelcomeCard";
import {
  getCountdown,
  greetingFor,
  isHappeningNow,
  plural,
  selectNextTrip,
} from "./lib/trips";
import type { TripSummary } from "./types";

/** One calm line that reflects where the traveler is right now. */
function subtitleFor(next: TripSummary | null, hasTrips: boolean): string {
  if (!next) {
    return hasTrips
      ? "Nothing on the horizon yet. Where to next?"
      : "Let's plan something worth remembering.";
  }

  if (isHappeningNow(next))
    return "You're on your trip. Enjoy every bit of it.";

  const countdown = getCountdown(next);

  return countdown.kind === "future"
    ? `${next.title} is ${countdown.days === 1 ? "tomorrow" : `${plural(countdown.days, "day")} away`}.`
    : "Your trip begins today.";
}

export default function HomePage() {
  const profile = useProfile();
  const firstName = profile.data?.preferredName?.trim().split(/\s+/)[0];

  const trips = useDashboardTrips();
  const memories = useDashboardMemories();

  const now = useMemo(() => new Date(), []);
  const nextTrip = useMemo(
    () => (trips.data ? selectNextTrip(trips.data) : null),
    [trips.data],
  );
  const otherTrips = useMemo(
    () => (trips.data ?? []).filter((t) => t._id !== nextTrip?._id),
    [trips.data, nextTrip],
  );

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-6 py-8 md:py-12 lg:px-10">
        {trips.isLoading ? (
          <DashboardSkeleton />
        ) : trips.isError ? (
          <ErrorState
            title="We couldn't load your trips"
            onRetry={() => void trips.refetch()}
          />
        ) : (
          <div className="space-y-12">
            <header className="flex flex-wrap items-end justify-between gap-6">
              <div className="space-y-3">
                <p className="eyebrow text-ink-soft">
                  {format(now, "EEEE, d MMMM")}
                </p>

                <h1 className="heading-display">
                  {greetingFor(now)}
                  {firstName ? `, ${firstName}` : ""}
                </h1>

                <p className="lead max-w-xl">
                  {subtitleFor(nextTrip, (trips.data?.length ?? 0) > 0)}
                </p>
              </div>

              {/* The one sunset moment on this screen. First-run has its own. */}
              {nextTrip && (
                <Button asChild size="lg" variant="accent">
                  <Link href={ROUTES.PLANNER}>
                    <Sparkles /> Plan with Voyager
                  </Link>
                </Button>
              )}
            </header>

            {nextTrip ? (
              <NextUpCard trip={nextTrip} />
            ) : (
              <WelcomeCard hasTrips={(trips.data?.length ?? 0) > 0} />
            )}

            {/* A row of zeros says nothing; show stats once there is something to count. */}
            {((trips.data?.length ?? 0) > 0 ||
              (memories.data?.length ?? 0) > 0) && (
              <StatsRow trips={trips.data ?? []} memories={memories.data} />
            )}

            <TripsSection
              trips={otherTrips}
              title={nextTrip ? "More trips" : "Your trips"}
            />

            <MemoriesSection
              memories={memories.data}
              isLoading={memories.isLoading}
              isError={memories.isError}
              onRetry={() => void memories.refetch()}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
