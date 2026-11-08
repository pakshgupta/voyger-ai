"use client";

import { Check, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

import type { PlanStage } from "../types";

/**
 * The steps Voyager really takes, in order. The active one comes from the
 * server (`stage`), so this shows what is actually happening: no timers, no
 * percentages.
 */
const STEPS: { stage: PlanStage; label: string }[] = [
  {
    stage: "finding_options",
    label: "Finding hotels, restaurants and things to do",
  },
  { stage: "drafting", label: "Drafting your days" },
  { stage: "checking", label: "Checking every day is complete and realistic" },
];

export function PlanningProgress({
  destination,
  stage = "finding_options",
  revising = false,
}: {
  destination?: string;
  stage?: PlanStage;
  revising?: boolean;
}) {
  // A revision reuses the options found the first time, so it starts at drafting.
  const steps = revising ? STEPS.slice(1) : STEPS;
  const found = steps.findIndex((s) => s.stage === stage);
  const current = found === -1 ? steps.length - 1 : found;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-gradient-dawn mx-auto max-w-xl rounded-2xl border border-line p-8 text-center sm:p-12"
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
        This usually takes under a minute. You can stay on this page; it will
        pick up where it left off if you refresh.
      </p>

      <ol className="mx-auto mt-8 max-w-sm space-y-3 text-left">
        {steps.map((step, i) => {
          const done = i < current;
          const active = i === current;

          return (
            <li
              key={step.stage}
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
                  <span className="size-2 animate-pulse-soft rounded-full bg-sunset-500 motion-reduce:animate-none" />
                ) : null}
              </span>
              <span>
                {step.label}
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
      className="mx-auto max-w-md rounded-2xl border border-line bg-card p-10 text-center shadow-card"
    >
      <p className="heading-3">Saving your trip…</p>
      <p className="mt-2 text-ink-soft">Just a moment.</p>
    </div>
  );
}
