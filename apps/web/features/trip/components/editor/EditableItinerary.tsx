"use client";

import { format } from "date-fns";
import { Hand } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Tabs } from "radix-ui";
import { useMemo, useState } from "react";

import { DayMap } from "@/features/planner/components/PlanPreview";
import { VenuePhoto } from "@/features/planner/components/VenuePhoto";
import { WeatherBadge } from "@/features/planner/components/WeatherStrip";
import { venueFor, type Venue } from "@/features/planner/lib/picks";
import type { WeatherOutlook } from "@/features/planner/types";
import { calendarDate, wallClock } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { defaultDayId, flattenDays, isToday, type FlatDay } from "../../lib/itinerary";
import type { Itinerary } from "../../types";
import { DayEditor } from "./DayEditor";

const venueOf = (
  activity: { title: string; description: string | null },
  venues: Venue[],
) => venueFor({ title: activity.title, description: activity.description ?? "" }, venues);

/** A fanned stack of the day's photos, like prints on a table. */
function PhotoFan({ photos }: { photos: Venue[] }) {
  if (!photos.length) return null;

  return (
    <div aria-hidden className="relative hidden h-28 w-56 shrink-0 sm:block">
      {photos.slice(0, 4).map((venue, i, all) => {
        const spread = all.length - 1 || 1;
        const rotate = -10 + (20 * i) / spread;

        return (
          <motion.div
            key={venue.id}
            initial={{ opacity: 0, y: 12, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate }}
            transition={{ delay: i * 0.06, type: "spring", stiffness: 260, damping: 22 }}
            className="absolute top-1 rounded-xl bg-card p-1 shadow-lift"
            style={{ left: `${i * 2.4}rem`, zIndex: i }}
          >
            <VenuePhoto
              src={venue.photoUrl}
              kind={venue.kind}
              className="size-24 rounded-lg"
            />
          </motion.div>
        );
      })}
    </div>
  );
}

/** The day as the day map wants it: active plans in time order. */
function mapDay(day: FlatDay) {
  const activities = day.activities
    .filter((a) => a.status !== "skipped" && a.status !== "cancelled")
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return {
    day: day.dayNumber,
    title: day.title ?? "",
    summary: day.summary ?? "",
    activities: activities.map((a) => ({
      time: wallClock(a.startTime),
      title: a.title,
      description: a.description ?? "",
      estimatedCost: null,
    })),
  };
}

/**
 * A saved trip's days, each one the traveler's to shape. Voyager's
 * suggestions are a starting point: times are approximate until pinned.
 */
export function EditableItinerary({
  itinerary,
  venues = [],
  weather,
  base,
}: {
  itinerary: Itinerary;
  venues?: Venue[];
  weather?: WeatherOutlook;
  base?: Venue;
}) {
  const days = useMemo(() => flattenDays(itinerary), [itinerary]);
  const [selected, setSelected] = useState<string | null>(() => defaultDayId(days));
  const multipleStays = itinerary.stays.length > 1;

  // Places Voyager found that aren't in the plan yet: ideas to add or swap in.
  const ideas = useMemo(() => {
    const used = new Set(
      days.flatMap((d) =>
        d.activities.flatMap((a) => {
          const venue = venueOf(a, venues);
          return venue ? [`${venue.kind}-${venue.id}`] : [];
        }),
      ),
    );

    return venues.filter(
      (v) => v.kind !== "hotel" && !used.has(`${v.kind}-${v.id}`),
    );
  }, [days, venues]);

  const weatherOn = (iso: string) =>
    weather?.status === "ok"
      ? weather.items.find((w) => w.date === iso.slice(0, 10))
      : undefined;

  const first = days[0];
  if (!first) return null;
  const current = selected ?? first._id;

  return (
    <Tabs.Root value={current} onValueChange={setSelected}>
      <Tabs.List
        aria-label="Trip days"
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-3 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {days.map((day) => {
          const date = calendarDate(day.date);
          const forecast = weatherOn(day.date);

          return (
            <Tabs.Trigger
              key={day._id}
              value={day._id}
              className={cn(
                "flex min-w-[4.75rem] shrink-0 flex-col items-center rounded-xl border px-3 py-2 outline-none transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                "border-line bg-card text-ink-soft hover:border-line-strong hover:text-foreground",
                "data-[state=active]:border-ocean-700 data-[state=active]:bg-ocean-700 data-[state=active]:text-white",
              )}
            >
              <span className="text-xs font-semibold uppercase tracking-wide opacity-80">
                {isToday(day) ? "Today" : format(date, "EEE")}
              </span>
              <span className="font-display text-xl font-medium leading-tight">
                {format(date, "d")}
              </span>
              <span className="text-[0.6875rem] opacity-80">{format(date, "MMM")}</span>
              {forecast && (
                <WeatherBadge
                  day={forecast}
                  className="mt-1 text-xs [&_*]:!text-current [&_svg]:size-3.5"
                />
              )}
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>

      <AnimatePresence mode="wait" initial={false}>
        {days
          .filter((day) => day._id === current)
          .map((day) => {
            const photos = day.activities
              .map((a) => venueOf(a, venues))
              .filter((v): v is Venue => Boolean(v?.photoUrl))
              .filter((v, i, all) => all.findIndex((x) => x.id === v.id) === i);
            const forecast = weatherOn(day.date);

            return (
              <Tabs.Content
                key={day._id}
                value={day._id}
                forceMount
                asChild
                className="mt-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <motion.div
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="space-y-6"
                >
                  <header className="flex items-start justify-between gap-6">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <p className="eyebrow text-lagoon-700">
                          Day {day.dayNumber} ·{" "}
                          {format(calendarDate(day.date), "EEEE d MMMM")}
                          {multipleStays ? ` · ${day.stayTitle}` : ""}
                        </p>
                        {forecast && <WeatherBadge day={forecast} />}
                      </div>
                      <h2 className="heading-2">{day.title || `Day ${day.dayNumber}`}</h2>
                      {day.summary && (
                        <p className="max-w-2xl text-ink-soft">{day.summary}</p>
                      )}
                      <p className="caption inline-flex items-center gap-1.5 pt-1">
                        <Hand className="size-3.5" aria-hidden />
                        Your day, your pace. Drag plans around, pin the times
                        that matter, and the rest flows.
                      </p>
                    </div>
                    <PhotoFan photos={photos} />
                  </header>

                  <DayEditor
                    tripId={itinerary.trip._id}
                    day={day}
                    days={days}
                    venues={venues}
                    ideas={ideas}
                  />

                  <DayMap day={mapDay(day)} venues={venues} base={base} />
                </motion.div>
              </Tabs.Content>
            );
          })}
      </AnimatePresence>
    </Tabs.Root>
  );
}
