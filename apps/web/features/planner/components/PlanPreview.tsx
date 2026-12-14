"use client";

import { format } from "date-fns";
import { BadgeCheck, MapPin } from "lucide-react";
import { Tabs } from "radix-ui";

import { cn } from "@/lib/utils";
import { formatMoney } from "@/features/trip/lib/itinerary";

import {
  dayRoute,
  isUnverifiedMeal,
  venueFor,
  type Venue,
} from "../lib/picks";
import { dayDate } from "../lib/plan";
import type { Plan, WeatherOutlook } from "../types";
import { Rating } from "./OptionsPanel";
import { TripMap, type MapPoint } from "./TripMap";
import { VenuePhoto } from "./VenuePhoto";
import { WeatherBadge } from "./WeatherStrip";

interface PlanPreviewProps {
  plan: Plan;
  startDate: string;
  currency: string;
  /** Live venues, to show photos and ratings for the ones in the plan. */
  venues?: Venue[];
  weather?: WeatherOutlook;
  /** Voyager's recommended hotel, the start and end of each day. */
  base?: Venue;
  /** Day to open on (e.g. today, during a trip); defaults to the first. */
  initialDay?: number;
}

/** The day's stops on a map, starting from the hotel. */
export function DayMap({
  day,
  venues,
  base,
}: {
  day: Plan["itinerary"][number];
  venues: Venue[];
  base?: Venue;
}) {
  const route = dayRoute(day, venues, base);

  // A single pin isn't a route; the itinerary says enough.
  if (route.stops.length < 2) return null;

  const points: MapPoint[] = [
    ...(route.base
      ? [
          {
            id: `base-${route.base.id}`,
            latitude: route.base.latitude,
            longitude: route.base.longitude,
            kind: "hotel" as const,
            name: route.base.name,
            detail: "Your base",
          },
        ]
      : []),
    ...route.stops.map((stop) => ({
      id: stop.venue.id,
      latitude: stop.venue.latitude,
      longitude: stop.venue.longitude,
      kind: stop.venue.kind,
      name: stop.venue.name,
      detail: `${stop.time} · ${stop.title}`,
      order: stop.order,
    })),
  ];

  return (
    <TripMap
      points={points}
      route
      label={`Map of day ${day.day}: ${route.stops.length} stops in order`}
      className="mt-6 h-64 sm:h-80"
    />
  );
}

const KIND_LABEL = {
  hotel: "Stay",
  restaurant: "Food",
  place: "Sight",
} as const;

/** Read-only day-by-day view of a draft. */
export function PlanPreview({
  plan,
  startDate,
  currency,
  venues = [],
  weather,
  base,
  initialDay,
}: PlanPreviewProps) {
  const days = [...plan.itinerary].sort((a, b) => a.day - b.day);
  const first = days[0];
  const weatherOn = (date: Date) =>
    weather?.status === "ok"
      ? weather.items.find((w) => w.date === format(date, "yyyy-MM-dd"))
      : undefined;

  if (!first) return null;

  return (
    <Tabs.Root
      defaultValue={String(
        days.some((d) => d.day === initialDay) ? initialDay : first.day,
      )}
    >
      <Tabs.List
        aria-label="Days in this plan"
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-3 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {days.map((day, index) => {
          const date = dayDate(startDate, index + 1);

          return (
            <Tabs.Trigger
              key={day.day}
              value={String(day.day)}
              className={cn(
                "flex min-w-[4.75rem] shrink-0 flex-col items-center rounded-xl border px-3 py-2 outline-none transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                "border-line bg-card text-ink-soft hover:border-line-strong hover:text-foreground",
                "data-[state=active]:border-ocean-700 data-[state=active]:bg-ocean-700 data-[state=active]:text-white",
              )}
            >
              <span className="text-xs font-semibold uppercase tracking-wide opacity-80">
                {format(date, "EEE")}
              </span>
              <span className="font-display text-xl font-medium leading-tight">
                {format(date, "d")}
              </span>
              <span className="text-[0.6875rem] opacity-80">
                {format(date, "MMM")}
              </span>
              {weatherOn(date) ? (
                <WeatherBadge
                  day={weatherOn(date)!}
                  className="mt-1 text-xs [&_*]:!text-current [&_svg]:size-3.5"
                />
              ) : null}
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>

      {days.map((day, index) => (
        <Tabs.Content
          key={day.day}
          value={String(day.day)}
          className="mt-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="eyebrow text-lagoon-700">
              Day {index + 1} ·{" "}
              {format(dayDate(startDate, index + 1), "EEEE d MMMM")}
            </p>
            {weatherOn(dayDate(startDate, index + 1)) ? (
              <WeatherBadge day={weatherOn(dayDate(startDate, index + 1))!} />
            ) : null}
          </div>
          <h3 className="heading-2 mt-1">{day.title}</h3>
          {day.summary && (
            <p className="mt-1 max-w-2xl text-ink-soft">{day.summary}</p>
          )}

          <DayMap day={day} venues={venues} base={base} />

          <ol className="mt-6">
            {day.activities.map((activity, i) => {
              const venue = venueFor(activity, venues);

              return (
                <li
                  key={`${activity.time}-${activity.title}-${i}`}
                  className="grid grid-cols-[3.5rem_1fr] gap-x-3 sm:grid-cols-[4.25rem_1fr] sm:gap-x-4"
                >
                  <span className="whitespace-nowrap pt-4 text-right font-display text-lg font-medium leading-tight tabular-nums">
                    {activity.time}
                  </span>

                  <div className="relative pb-4 pl-6 sm:pl-7">
                    <span
                      aria-hidden
                      className="absolute -left-px top-0 h-full w-px bg-line-strong"
                    />
                    <span
                      aria-hidden
                      className="absolute -left-[5px] top-[1.375rem] size-[0.6875rem] rounded-full bg-ocean-500 ring-4 ring-paper"
                    />

                    <article className="flex gap-4 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
                      <div className="min-w-0 flex-1">
                        {venue && (
                          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-mute">
                            {KIND_LABEL[venue.kind]}
                            {activity.venueId === venue.id && (
                              <span className="ml-2 inline-flex items-center gap-1 normal-case tracking-normal text-lagoon-700">
                                <BadgeCheck className="size-3.5" aria-hidden />
                                From live listings
                              </span>
                            )}
                          </p>
                        )}
                        {!venue && isUnverifiedMeal(activity) && (
                          <p className="mb-1 text-xs font-semibold text-sunset-700">
                            Not in live listings: check it&apos;s open
                          </p>
                        )}
                        <h4 className="heading-3">{activity.title}</h4>
                        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">
                          {activity.description}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                          {venue && (
                            <Rating
                              rating={venue.rating}
                              count={venue.reviewCount}
                            />
                          )}
                          {activity.estimatedCost ? (
                            <span className="caption">
                              <span className="sr-only">Estimated cost </span>
                              about{" "}
                              {formatMoney(activity.estimatedCost, currency)}
                            </span>
                          ) : null}
                          {venue?.mapsUrl && (
                            <a
                              href={venue.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm font-semibold text-ocean-700 underline-offset-4 hover:underline"
                            >
                              <MapPin className="size-3.5" aria-hidden />
                              Map
                              <span className="sr-only">
                                {" "}
                                for {venue.name} (opens in a new tab)
                              </span>
                            </a>
                          )}
                        </div>
                      </div>
                      {venue?.photoUrl && (
                        <VenuePhoto
                          src={venue.photoUrl}
                          kind={venue.kind}
                          className="hidden size-24 shrink-0 rounded-xl sm:block md:size-28"
                        />
                      )}
                    </article>
                  </div>
                </li>
              );
            })}
          </ol>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
