"use client";

import { format } from "date-fns";
import { CalendarX2 } from "lucide-react";
import Link from "next/link";
import { Tabs } from "radix-ui";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/core/EmptyState";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { calendarDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { defaultDayId, flattenDays, isToday } from "../lib/itinerary";
import type { Itinerary } from "../types";
import { ActivityTimeline } from "./ActivityTimeline";

export function ItineraryView({ itinerary }: { itinerary: Itinerary }) {
  const days = useMemo(() => flattenDays(itinerary), [itinerary]);
  const [selected, setSelected] = useState<string | null>(() =>
    defaultDayId(days),
  );
  const multipleStays = itinerary.stays.length > 1;

  const first = days[0];

  if (!first) {
    return (
      <EmptyState
        icon={<CalendarX2 />}
        title="No itinerary yet"
        description="This trip doesn't have any days planned. Ask Voyager to draft an itinerary you can review."
        action={
          <Button asChild variant="accent">
            <Link href={ROUTES.PLANNER}>Plan with Voyager</Link>
          </Button>
        }
      />
    );
  }

  return (
    <Tabs.Root value={selected ?? first._id} onValueChange={setSelected}>
      <Tabs.List
        aria-label="Trip days"
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-3 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {days.map((day) => {
          const date = calendarDate(day.date);
          const today = isToday(day);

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
                {today ? "Today" : format(date, "EEE")}
              </span>
              <span className="font-display text-xl font-medium leading-tight">
                {format(date, "d")}
              </span>
              <span className="text-[0.6875rem] opacity-80">
                {format(date, "MMM")}
              </span>
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>

      {days.map((day) => (
        <Tabs.Content
          key={day._id}
          value={day._id}
          className="mt-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <div className="mb-6 space-y-1">
            <p className="eyebrow text-lagoon-700">
              Day {day.dayNumber} · {format(calendarDate(day.date), "EEEE d MMMM")}
              {multipleStays ? ` · ${day.stayTitle}` : ""}
            </p>

            <h2 className="heading-2">{day.title || `Day ${day.dayNumber}`}</h2>

            {day.summary && (
              <p className="max-w-2xl text-ink-soft">{day.summary}</p>
            )}
          </div>

          {day.activities.length === 0 ? (
            <EmptyState
              className="py-10"
              title="Nothing planned for this day"
              description="A free day. Leave it open, or ask Voyager for ideas."
            />
          ) : (
            <ActivityTimeline activities={day.activities} />
          )}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
