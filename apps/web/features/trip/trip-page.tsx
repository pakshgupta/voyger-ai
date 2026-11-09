"use client";

import { isAxiosError } from "axios";
import {
  ArrowLeft,
  Images,
  LifeBuoy,
  MapPinOff,
  MessageCircle,
  Plane,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";

import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { selectNextTrip } from "@/features/home/lib/trips";
import { useDashboardTrips } from "@/queries/dashboard";
import { useItinerary } from "@/queries/trip";

import { DeleteTripButton } from "./components/DeleteTripButton";
import { ItineraryView } from "./components/ItineraryView";
import { SavedTripView } from "./components/SavedTripView";
import { TripBanner } from "./components/TripBanner";
import { PlannerNotes, TripSummaryCard } from "./components/TripSidebar";
import { TripSkeleton } from "./components/TripSkeleton";
import { flattenDays } from "./lib/itinerary";

function BackLink({
  tripId,
  title,
  member,
}: {
  tripId?: string;
  title?: string;
  /** A friend's trip you joined: no deleting it or chatting about it. */
  member?: boolean;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <Link
        href={ROUTES.DASHBOARD}
        className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-ocean-700 underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden /> Home
      </Link>

      {tripId && (
        // Labels show from tablet up; on a phone the icons keep it one row.
        <div className="flex gap-1.5">
          <Button asChild variant="outline" size="sm" aria-label="Travelling together">
            <Link href={`${ROUTES.GROUP}?id=${tripId}`}>
              <Users className="text-ocean-700" />
              <span className="hidden sm:inline">Group</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" aria-label="Help and safety">
            <Link href={`/safety?id=${tripId}`}>
              <LifeBuoy className="text-brick-700" />
              <span className="hidden sm:inline">Help &amp; safety</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" aria-label="Photos and journey">
            <Link href={`/journal?id=${tripId}`}>
              <Images />
              <span className="hidden sm:inline">Photos &amp; journey</span>
            </Link>
          </Button>
          {!member && (
            <>
              <Button asChild variant="outline" size="sm" aria-label="Ask Voyager about this trip">
                <Link href={`${ROUTES.COMPANION}?trip=${tripId}`}>
                  <MessageCircle />
                  <span className="hidden sm:inline">Ask Voyager</span>
                </Link>
              </Button>
              <DeleteTripButton tripId={tripId} title={title ?? "this trip"} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * `/trip?id=…` shows that trip. With no id (the "Today" nav item) it opens
 * the trip you are on, or the next one coming up.
 */
export default function TripPage() {
  const router = useRouter();
  const id = useSearchParams().get("id");

  const trips = useDashboardTrips();
  const featured = useMemo(
    () => (trips.data ? selectNextTrip(trips.data) : null),
    [trips.data],
  );

  useEffect(() => {
    if (!id && featured) router.replace(`${ROUTES.TRIP}?id=${featured._id}`);
  }, [id, featured, router]);

  const itinerary = useItinerary(id);
  const days = useMemo(
    () => (itinerary.data ? flattenDays(itinerary.data) : []),
    [itinerary.data],
  );

  const body = (() => {
    // No id: waiting on the trips list to pick one.
    if (!id) {
      if (trips.isLoading || featured) return <TripSkeleton />;

      if (trips.isError) {
        return (
          <ErrorState
            title="We couldn't load your trips"
            onRetry={() => void trips.refetch()}
          />
        );
      }

      return (
        <EmptyState
          icon={<Plane />}
          title="No trip to show yet"
          description="When you plan a trip, its day-by-day itinerary will live here."
          action={
            <Button asChild variant="accent">
              <Link href={ROUTES.PLANNER}>Plan with Voyager</Link>
            </Button>
          }
        />
      );
    }

    if (itinerary.isLoading) return <TripSkeleton />;

    if (itinerary.isError) {
      const notFound =
        isAxiosError(itinerary.error) &&
        itinerary.error.response?.status === 404;

      return notFound ? (
        <EmptyState
          icon={<MapPinOff />}
          title="We couldn't find that trip"
          description="It may have been deleted, or it belongs to a different account."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.DASHBOARD}>Back to home</Link>
            </Button>
          }
        />
      ) : (
        <ErrorState
          title="We couldn't load this trip"
          onRetry={() => void itinerary.refetch()}
        />
      );
    }

    if (!itinerary.data) return null;

    const stayNotes = itinerary.data.stays.find((s) => s.planningNotes);
    const options = itinerary.data.context?.options;

    // Trips saved with their planning context get the full view; older ones
    // keep the plain itinerary.
    if (options) {
      return (
        <div className="space-y-10">
          <SavedTripView
            itinerary={itinerary.data}
            options={options}
            readOnly={itinerary.data.access === "member"}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <TripSummaryCard itinerary={itinerary.data} days={days} />
            <PlannerNotes notes={stayNotes?.planningNotes ?? null} />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        <TripBanner trip={itinerary.data.trip} />

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <ItineraryView itinerary={itinerary.data} />

          <aside className="space-y-4 lg:sticky lg:top-24">
            <TripSummaryCard itinerary={itinerary.data} days={days} />
            <PlannerNotes notes={stayNotes?.planningNotes ?? null} />
          </aside>
        </div>
      </div>
    );
  })();

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-6 py-8 md:py-10 lg:px-10">
        <BackLink
          tripId={itinerary.data?.trip._id}
          title={itinerary.data?.trip.title}
          member={itinerary.data?.access === "member"}
        />
        {body}
      </div>
    </AppShell>
  );
}
