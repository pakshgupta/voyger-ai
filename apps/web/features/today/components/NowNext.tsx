import { ArrowRight, Moon } from "lucide-react";

import { type ActivityPhase, toMinutes, untilLabel } from "../lib/now";
import type { TodayActivity } from "../types";

/**
 * The one sunset moment on Today: what's happening now, and what's next with
 * how long until it starts.
 */
export function NowNext({
  activities,
  phases,
  nowMinutes,
  onSkip,
}: {
  activities: TodayActivity[];
  phases: Map<string, ActivityPhase>;
  nowMinutes: number;
  onSkip?: (activity: TodayActivity) => void;
}) {
  const current = activities.find((a) => phases.get(a._id) === "now");
  const next = activities.find((a) => phases.get(a._id) === "next");

  if (!current && !next) {
    return (
      <section className="flex items-center gap-4 rounded-3xl border border-line bg-card p-6 shadow-card sm:p-8">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ocean-50 text-ocean-700">
          <Moon className="size-6" aria-hidden />
        </div>
        <div>
          <h2 className="heading-2">That's everything for today</h2>
          <p className="mt-1 text-ink-soft">
            {activities.length
              ? "The rest of the day is yours."
              : "Nothing was planned, so take it at your own pace."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Now and next"
      className="overflow-hidden rounded-3xl bg-gradient-to-br from-sunset-600 to-sunset-800 p-6 text-white shadow-card sm:p-8"
    >
      {current && (
        <div>
          <p className="eyebrow text-white/80">Now · until {current.end}</p>
          <h2 className="mt-2 font-display text-3xl font-medium leading-tight sm:text-4xl">
            {current.title}
          </h2>
        </div>
      )}

      {next && (
        <div
          className={
            current ? "mt-6 border-t border-white/25 pt-5" : undefined
          }
        >
          <p className="eyebrow text-white/80">
            Next · {next.start} · {untilLabel(toMinutes(next.start) - nowMinutes)}
          </p>
          <p
            className={
              current
                ? "mt-1.5 flex items-center gap-2 text-lg font-semibold"
                : "mt-2 font-display text-3xl font-medium leading-tight sm:text-4xl"
            }
          >
            {current && <ArrowRight className="size-5 shrink-0" aria-hidden />}
            {next.title}
          </p>
          {onSkip && !next.pinned && (
            <button
              type="button"
              onClick={() => onSkip(next)}
              className="mt-3 rounded-full border border-white/40 px-3 py-1 text-sm font-semibold text-white/90 outline-none transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              Skip it
            </button>
          )}
        </div>
      )}
    </section>
  );
}
