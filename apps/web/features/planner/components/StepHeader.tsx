"use client";

import { Check } from "lucide-react";

import { formatMoney } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

export const PLAN_STEPS = [
  "Getting there",
  "Where to stay",
  "Day plan",
  "Review and save",
] as const;

/**
 * Where the traveler is in the guided planner, and where the money stands:
 * the budget, what's been set aside so far, and what's left.
 */
export function StepHeader({
  step,
  destination,
  currency,
  budget,
  spent = [],
}: {
  /** 0-based index into PLAN_STEPS. */
  step: number;
  destination?: string;
  currency: string;
  budget: number | null;
  /** What's been committed so far, e.g. [{ label: "Train", amount: 12000 }]. */
  spent?: { label: string; amount: number }[];
}) {
  const money = (n: number) => formatMoney(n, currency);
  const used = spent.reduce((sum, s) => sum + s.amount, 0);
  const left = budget !== null ? budget - used : null;

  return (
    <header className="mb-6 space-y-4">
      <ol
        aria-label="Planning steps"
        className="flex flex-wrap items-center gap-x-1.5 gap-y-2 text-xs"
      >
        {PLAN_STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-1.5">
            <span
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-full px-2 font-medium",
                i < step && "text-moss-700",
                i === step && "bg-ocean-50 text-ocean-800",
                i > step && "text-ink-mute",
              )}
            >
              {i < step ? (
                <Check className="size-3.5" aria-hidden />
              ) : (
                <span className="tabular-nums">{i + 1}.</span>
              )}
              {label}
            </span>
            {i < PLAN_STEPS.length - 1 && (
              <span aria-hidden className="h-px w-3 bg-line-strong sm:w-5" />
            )}
          </li>
        ))}
      </ol>

      {budget !== null && (
        <div className="rounded-xl border border-line bg-card px-4 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <span className="text-ink-soft">
              {destination ? `${destination} · ` : ""}Budget{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {money(budget)}
              </span>
            </span>
            {spent.length > 0 && (
              <span className="text-ink-soft">
                {spent.map((s) => `${s.label} ${money(s.amount)}`).join(" · ")}
              </span>
            )}
            <span
              className={cn(
                "font-semibold tabular-nums",
                left !== null && left < 0 ? "text-brick-700" : "text-moss-700",
              )}
            >
              {money(left ?? 0)} left
            </span>
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep"
            aria-hidden
          >
            <div
              className="h-full rounded-full bg-ocean-600"
              style={{ width: `${Math.min(100, (used / budget) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </header>
  );
}
