"use client";

import { format } from "date-fns";
import { Tabs } from "radix-ui";

import { cn } from "@/lib/utils";
import { formatMoney } from "@/features/trip/lib/itinerary";

import { dayDate } from "../lib/plan";
import type { Plan } from "../types";

interface PlanPreviewProps {
  plan: Plan;
  startDate: string;
  currency: string;
}

/** Read-only day-by-day view of a draft. */
export function PlanPreview({ plan, startDate, currency }: PlanPreviewProps) {
  const days = [...plan.itinerary].sort((a, b) => a.day - b.day);
  const first = days[0];

  if (!first) return null;

  return (
    <Tabs.Root defaultValue={String(first.day)}>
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
          <p className="eyebrow text-lagoon-700">
            Day {index + 1} · {format(dayDate(startDate, index + 1), "EEEE d MMMM")}
          </p>
          <h3 className="heading-2 mt-1">{day.title}</h3>
          {day.summary && (
            <p className="mt-1 max-w-2xl text-ink-soft">{day.summary}</p>
          )}

          <ol className="mt-6">
            {day.activities.map((activity, i) => (
              <li
                key={`${activity.time}-${activity.title}-${i}`}
                className="grid grid-cols-[3.25rem_1fr] gap-x-4 sm:grid-cols-[4rem_1fr] sm:gap-x-5"
              >
                <span className="pt-4 text-right font-display text-lg font-medium leading-tight tabular-nums">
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

                  <article className="rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
                    <h4 className="heading-3">{activity.title}</h4>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">
                      {activity.description}
                    </p>
                    {activity.estimatedCost ? (
                      <p className="caption mt-3">
                        <span className="sr-only">Estimated cost </span>
                        about {formatMoney(activity.estimatedCost, currency)}
                      </p>
                    ) : null}
                  </article>
                </div>
              </li>
            ))}
          </ol>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
