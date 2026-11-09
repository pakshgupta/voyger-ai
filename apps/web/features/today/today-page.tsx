"use client";

import { format, parseISO } from "date-fns";
import {
  LifeBuoy,
  CalendarDays,
  Hotel,
  Map as MapIcon,
  Sparkles,
  Umbrella,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { WeatherBadge } from "@/features/planner/components/WeatherStrip";
import { isWet, weatherLook } from "@/features/planner/lib/weather";
import { plural } from "@/features/home/lib/trips";
import {
  useSetActivityDone,
  useSkipActivity,
  useToday,
} from "@/queries/today";

import { DayActions } from "./components/DayActions";
import { DayPlan } from "./components/DayPlan";
import { GroupMoney } from "./components/GroupMoney";
import { NowNext } from "./components/NowNext";
import { ReminderList } from "./components/ReminderList";
import { clockIn, formatClock, phases, useNow } from "./lib/now";
import { placeName } from "./lib/place";
import type { TodayDay, TodayTrip } from "./types";

const dayLabel = (date: string) => format(parseISO(date), "EEEE d MMMM");

function TodaySkeleton() {
  return (
    <div className="space-y-8" aria-busy aria-label="Loading today">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-72" />
      </div>
      <Skeleton className="h-40 w-full rounded-2xl" />
      <div className="space-y-3">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function WeatherNote({ view }: { view: TodayTrip }) {
  if (!view.weather) return null;

  const { label } = weatherLook(view.weather.code);
  const wet = isWet(view.weather);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <WeatherBadge day={view.weather} />
      <span className="text-sm text-ink-soft">{label}</span>
      {wet && (
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-ocean-700">
          <Umbrella className="size-4" aria-hidden />
          Take an umbrella
        </span>
      )}
    </div>
  );
}

function Sidebar({
  view,
  tomorrow,
}: {
  view: TodayTrip;
  tomorrow: TodayDay | null;
}) {
  const place = placeName(view.trip.destination);

  return (
    <aside className="space-y-5">
      {view.stay && (
        <section className="rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <Hotel className="size-4 text-ocean-700" aria-hidden />
            <h2 className="heading-3">Your base</h2>
          </div>
          <p className="mt-3 font-semibold">{view.stay.name}</p>
          <p className="mt-1 text-sm text-ink-soft">{view.stay.reason}</p>
        </section>
      )}

      {tomorrow && (
        <section className="rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 text-ocean-700" aria-hidden />
            <h2 className="heading-3">Tomorrow</h2>
          </div>
          {tomorrow.title && <p className="mt-3 font-semibold">{tomorrow.title}</p>}
          {tomorrow.activities.length ? (
            <ul className="mt-2 space-y-1.5 text-sm">
              {tomorrow.activities.slice(0, 4).map((a) => (
                <li key={a._id} className="flex gap-3">
                  <span className="w-11 shrink-0 tabular-nums text-ink-soft">
                    {a.start}
                  </span>
                  <span>{a.title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">Nothing planned yet.</p>
          )}
        </section>
      )}

      <GroupMoney tripId={view.trip._id} />

      {view.access !== "member" && (
        <ReminderList
          reminders={view.reminders}
          timeZone={view.timeZone}
          place={place}
        />
      )}

      <Button asChild variant="outline" className="w-full">
        <Link href={`${ROUTES.TRIP}?id=${view.trip._id}`}>
          <MapIcon /> Open the full trip
        </Link>
      </Button>
    </aside>
  );
}

/** Why a joined trip has no done or skip buttons. */
function PlannedBy() {
  return (
    <p className="rounded-xl bg-ocean-50 px-4 py-3 text-sm text-ocean-800">
      You joined this trip, so the plan is your friend&apos;s to change. Add
      what you spend and vote on plans in the group.
    </p>
  );
}

function Traveling({ view }: { view: TodayTrip }) {
  const now = useNow();
  const clock = clockIn(view.timeZone, now);
  const setDone = useSetActivityDone();
  const skip = useSkipActivity();
  // A friend's trip: follow the day, but the plan is theirs to change.
  const member = view.access === "member";

  const activities = view.today?.activities ?? [];
  const live = useMemo(
    () => phases(activities, clock.minutes),
    [activities, clock.minutes],
  );

  const place = placeName(view.trip.destination);
  // Only worth saying when the traveler's own clock reads differently.
  const ownClock = clockIn(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    now,
  );
  const showLocalTime =
    view.timeZone !== null && ownClock.minutes !== clock.minutes;

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="eyebrow text-ocean-700">
          Day {view.dayNumber} of {view.trip.totalDays} · {place}
        </p>
        <h1 className="heading-display">
          {view.today?.title ?? dayLabel(clock.date)}
        </h1>
        <p className="lead">
          {dayLabel(clock.date)}
          {showLocalTime && <> · It&apos;s {formatClock(clock.minutes)} in {place}</>}
        </p>
        <WeatherNote view={view} />
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <NowNext
            activities={activities}
            phases={live}
            nowMinutes={clock.minutes}
            onSkip={
              member
                ? undefined
                : (activity) =>
                    skip.mutate(
                      { id: activity._id, skipped: true },
                      {
                        onSuccess: () =>
                          toast(`Skipping ${activity.title}`, {
                            action: {
                              label: "Undo",
                              onClick: () =>
                                skip.mutate({
                                  id: activity._id,
                                  skipped: false,
                                }),
                            },
                          }),
                      },
                    )
            }
          />

          <Link
            href={`/safety?id=${view.trip._id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm transition-colors hover:bg-paper"
          >
            <span className="inline-flex items-center gap-2 font-semibold">
              <LifeBuoy className="size-4 text-brick-700" aria-hidden />
              Need help? Emergency numbers and help nearby
            </span>
            <span aria-hidden className="text-ink-soft">→</span>
          </Link>

          {member && <PlannedBy />}

          {view.today && !member && (
            <DayActions
              tripId={view.trip._id}
              dayId={view.today._id}
              now={formatClock(clock.minutes)}
            />
          )}

          {activities.length > 0 && (
            <section aria-labelledby="plan-heading" className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="plan-heading" className="heading-2">
                  Today&apos;s plan
                </h2>
                <p className="caption">
                  {activities.filter((a) => a.isCompleted).length} of{" "}
                  {activities.filter((a) => a.status !== "skipped").length}{" "}
                  done
                </p>
              </div>

              <DayPlan
                activities={activities}
                phases={live}
                busyId={setDone.isPending ? setDone.variables?.id : null}
                onToggle={
                  member
                    ? undefined
                    : (activity, done) =>
                        setDone.mutate({ id: activity._id, done })
                }
              />
            </section>
          )}
        </div>

        <Sidebar view={view} tomorrow={view.tomorrow} />
      </div>
    </div>
  );
}

function Upcoming({ view }: { view: TodayTrip }) {
  const place = placeName(view.trip.destination);
  const first = view.today;

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="eyebrow text-ocean-700">
          {view.access === "member" ? "A trip you joined" : "Your next trip"}
        </p>
        <h1 className="heading-display">{view.trip.title}</h1>
        <p className="lead">
          {view.daysUntil === 1
            ? `You leave for ${place} tomorrow.`
            : `${place} in ${plural(view.daysUntil, "day")}.`}{" "}
          Once you&apos;re there, this page follows your day: what&apos;s on
          now, what&apos;s next, and the weather.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="first-day-heading" className="space-y-4">
          <div className="space-y-2">
            <h2 id="first-day-heading" className="heading-2">
              Day 1{first?.title ? `: ${first.title}` : ""}
            </h2>
            <p className="caption">{dayLabel(view.trip.startDate)}</p>
            <WeatherNote view={view} />
          </div>

          {first?.activities.length ? (
            <DayPlan activities={first.activities} />
          ) : (
            <p className="text-ink-soft">Nothing planned for the first day yet.</p>
          )}
        </section>

        <Sidebar view={view} tomorrow={null} />
      </div>
    </div>
  );
}

export default function TodayPage() {
  const today = useToday();
  const now = useNow(60_000);
  const view = today.data;

  // Past midnight at the destination, the server's answer is yesterday's.
  const timeZone = view && view.state !== "none" ? view.timeZone : null;
  const date = view ? clockIn(timeZone, now).date : null;
  const { refetch } = today;

  useEffect(() => {
    if (view && date && date !== view.local.date) void refetch();
  }, [date, view, refetch]);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-6 py-8 md:py-12 lg:px-10">
        {today.isLoading ? (
          <TodaySkeleton />
        ) : today.isError || !view ? (
          <ErrorState
            title="We couldn't load today"
            onRetry={() => void today.refetch()}
          />
        ) : view.state === "traveling" ? (
          <Traveling view={view} />
        ) : view.state === "upcoming" ? (
          <Upcoming view={view} />
        ) : (
          <EmptyState
            icon={<MapIcon />}
            title="No trip on the go"
            description="When you're travelling, this is where your day lives: what's on now, what's next, and the weather. Plan a trip and Voyager will remind you before you go."
            action={
              <Button asChild variant="accent">
                <Link href={ROUTES.PLANNER}>
                  <Sparkles /> Plan a trip
                </Link>
              </Button>
            }
          />
        )}
      </div>
    </AppShell>
  );
}
