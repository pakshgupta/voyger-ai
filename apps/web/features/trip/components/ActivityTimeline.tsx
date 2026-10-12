import { Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { wallClock } from "@/lib/dates";

import {
  CATEGORY,
  formatDuration,
  formatMoney,
} from "../lib/itinerary";
import type { ItineraryActivity } from "../types";

function ActivityItem({ activity }: { activity: ItineraryActivity }) {
  const category = CATEGORY[activity.category] ?? CATEGORY.other;
  const { amount, currency } = activity.estimatedCost;

  return (
    <li className="relative grid grid-cols-[3.25rem_1fr] gap-x-4 sm:grid-cols-[4rem_1fr] sm:gap-x-5">
      <time
        dateTime={activity.startTime}
        className="pt-4 text-right font-display text-lg font-medium leading-tight tabular-nums text-foreground"
      >
        {wallClock(activity.startTime)}
      </time>

      {/* Dot and rail */}
      <div className="relative pb-4 pl-6 sm:pl-7">
        <span
          aria-hidden
          className="absolute -left-px top-0 h-full w-px bg-line-strong"
        />
        <span
          aria-hidden
          className={cn(
            "absolute -left-[5px] top-[1.375rem] size-[0.6875rem] rounded-full ring-4 ring-paper",
            category.dot,
          )}
        />

        <article className="rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h3 className="heading-3 text-foreground">{activity.title}</h3>

            <Badge variant={category.badge}>{category.label}</Badge>
          </div>

          {activity.description && (
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">
              {activity.description}
            </p>
          )}

          <p className="caption mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden />
              {formatDuration(activity.estimatedDuration)}
            </span>

            {amount > 0 && (
              <span>
                <span className="sr-only">Estimated cost </span>
                about {formatMoney(amount, currency)}
              </span>
            )}
          </p>
        </article>
      </div>
    </li>
  );
}

export function ActivityTimeline({
  activities,
}: {
  activities: ItineraryActivity[];
}) {
  return (
    <ol className="space-y-0">
      {activities.map((activity) => (
        <ActivityItem key={activity._id} activity={activity} />
      ))}
    </ol>
  );
}
