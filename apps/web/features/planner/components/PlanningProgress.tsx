"use client";

import { Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * What the planner genuinely does, in order: read what Voyager remembers about
 * you, draft the days, then check the draft against your dates and budget.
 * The timings are a guess at pacing, not a real progress signal, so the copy
 * never claims a percentage.
 */
const STAGES = [
  { label: "Reading your preferences", after: 0 },
  { label: "Drafting your days", after: 6_000 },
  { label: "Checking it fits your dates and budget", after: 22_000 },
] as const;

export function PlanningProgress({
  destination,
  revising = false,
}: {
  destination?: string;
  revising?: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - started), 1_000);

    return () => clearInterval(timer);
  }, []);

  const current = STAGES.reduce(
    (index, stage, i) => (elapsed >= stage.after ? i : index),
    0,
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-gradient-dawn mx-auto max-w-xl rounded-3xl border border-line p-8 text-center sm:p-12"
    >
      <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-card text-sunset-600 shadow-card">
        <Sparkles className="size-7 animate-pulse-soft motion-reduce:animate-none" />
      </div>

      <h2 className="heading-2 mt-6">
        {revising
          ? "Revising your plan"
          : destination
            ? `Planning ${destination}`
            : "Planning your trip"}
      </h2>

      <p className="mt-2 text-ink-soft">
        This can take up to a minute. Feel free to stay on this page.
      </p>

      <ol className="mx-auto mt-8 max-w-sm space-y-3 text-left">
        {STAGES.map((stage, i) => {
          const done = i < current;
          const active = i === current;

          return (
            <li
              key={stage.label}
              className={cn(
                "flex items-center gap-3 text-[0.9375rem]",
                done || active ? "text-foreground" : "text-ink-mute",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border",
                  done && "border-lagoon-700 bg-lagoon-700 text-white",
                  active && "border-sunset-500 bg-sunset-50",
                  !done && !active && "border-line-strong",
                )}
              >
                {done ? (
                  <Check className="size-3.5" />
                ) : active ? (
                  <span className="size-2 rounded-full bg-sunset-500 animate-pulse-soft motion-reduce:animate-none" />
                ) : null}
              </span>
              <span>
                {stage.label}
                {done && <span className="sr-only"> (done)</span>}
                {active && <span className="sr-only"> (in progress)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function SavingProgress() {
  return (
    <div
      role="status"
      className="mx-auto max-w-md rounded-3xl border border-line bg-card p-10 text-center shadow-card"
    >
      <p className="heading-3">Saving your trip…</p>
      <p className="mt-2 text-ink-soft">Just a moment.</p>
    </div>
  );
}
