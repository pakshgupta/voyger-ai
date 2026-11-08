"use client";

import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CATEGORY } from "@/features/trip/lib/itinerary";
import type { ActivityCategory } from "@/features/trip/types";
import { cn } from "@/lib/utils";

import type { ActivityPhase } from "../lib/now";
import type { TodayActivity } from "../types";

const PHASE_LABEL: Partial<Record<ActivityPhase, string>> = {
  now: "Now",
  next: "Next",
  skipped: "Skipped",
};

function DoneToggle({
  activity,
  onToggle,
  busy,
}: {
  activity: TodayActivity;
  onToggle: (done: boolean) => void;
  busy: boolean;
}) {
  const done = activity.isCompleted;

  return (
    <button
      type="button"
      onClick={() => onToggle(!done)}
      disabled={busy}
      aria-pressed={done}
      aria-label={done ? `Mark "${activity.title}" not done` : `Mark "${activity.title}" done`}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border-2 transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50",
        done
          ? "border-moss-600 bg-moss-600 text-white hover:bg-moss-700"
          : "border-line-strong bg-card text-transparent hover:border-moss-600 hover:text-moss-600",
      )}
    >
      <Check className="size-4" aria-hidden />
    </button>
  );
}

/**
 * One day's plans in time order. With `phases`, the day is live: what's on
 * now and next are marked, earlier plans fade, and plans can be ticked off.
 */
export function DayPlan({
  activities,
  phases,
  onToggle,
  busyId,
}: {
  activities: TodayActivity[];
  phases?: Map<string, ActivityPhase>;
  onToggle?: (activity: TodayActivity, done: boolean) => void;
  busyId?: string | null;
}) {
  return (
    <ol className="space-y-2">
      {activities.map((activity) => {
        const phase = phases?.get(activity._id);
        const category =
          CATEGORY[activity.category as ActivityCategory] ?? CATEGORY.other;
        const highlight = phase === "now" || phase === "next";
        const faded =
          phase === "done" || phase === "past" || phase === "skipped";

        return (
          <li
            key={activity._id}
            className={cn(
              "flex items-start gap-3 rounded-xl border bg-card p-3 transition-opacity sm:gap-4 sm:p-4",
              phase === "now"
                ? "border-sunset-400 ring-1 ring-sunset-400"
                : phase === "next"
                  ? "border-ocean-300"
                  : "border-line",
              faded && "opacity-70",
            )}
          >
            <time
              className={cn(
                "w-11 shrink-0 pt-0.5 text-sm font-semibold leading-tight tabular-nums",
                faded ? "text-ink-soft" : "text-foreground",
              )}
            >
              {activity.start}
            </time>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {phase && PHASE_LABEL[phase] && (
                  <span
                    className={cn(
                      "eyebrow",
                      phase === "now"
                        ? "text-sunset-700"
                        : phase === "skipped"
                          ? "text-ink-mute"
                          : "text-ocean-700",
                    )}
                  >
                    {PHASE_LABEL[phase]}
                  </span>
                )}
                <Badge variant={category.badge}>{category.label}</Badge>
              </div>

              <h3
                className={cn(
                  "mt-1 text-[0.9375rem] font-semibold leading-snug",
                  (phase === "done" || phase === "skipped") &&
                    "line-through decoration-ink-mute",
                )}
              >
                {activity.title}
              </h3>

              {activity.description && (highlight || !phases) && (
                <p
                  className={cn(
                    "mt-1 text-sm leading-relaxed text-ink-soft",
                    // In a preview every plan has a description: keep it short.
                    !highlight && "line-clamp-2",
                  )}
                >
                  {activity.description}
                </p>
              )}
            </div>

            {onToggle && (
              <DoneToggle
                activity={activity}
                busy={busyId === activity._id}
                onToggle={(done) => onToggle(activity, done)}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
