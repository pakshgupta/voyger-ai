"use client";

import { ArrowRight, CircleSlash } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import { roundBudgetUp } from "../lib/plan";
import type { PlannerFormValues } from "../schema";
import type { TravelStep as Step } from "../types";
import { StepHeader } from "./StepHeader";
import { TravelOptions } from "./TravelOptions";

/**
 * Step 1 of the guided planner: how to get there and back. Every way shows
 * its fare range and what the whole trip comes to at the least; ways that
 * can't fit the budget can't be chosen. Nothing is drafted yet.
 */
export function TravelStep({
  step,
  form,
  busy,
  onChoose,
  onLeave,
}: {
  step: Step;
  form: PlannerFormValues;
  busy: boolean;
  onChoose: (travelId: string) => void;
  /** Ends the run: plans again with `patch`, or back to the form. */
  onLeave: (patch?: Partial<PlannerFormValues>) => void;
}) {
  const money = (n: number) => formatMoney(n, form.currency);
  const [selected, setSelected] = useState(step.suggestedId ?? null);
  const byId = new Map(step.choices.map((c) => [c.option.id, c]));
  const travel = {
    status: "ok" as const,
    // "Voyager's pick" is the suggestion that fits, not the model's raw pick.
    items: step.choices.map((c) => ({
      ...c.option,
      recommended: c.option.id === step.suggestedId,
    })),
    headline: step.headline,
  };
  const chosen = selected ? byId.get(selected) : undefined;
  const cheapest = Math.min(
    ...step.choices.flatMap((c) => (c.minimum !== null ? [c.minimum] : [])),
  );

  return (
    <div className="mx-auto max-w-2xl">
      <StepHeader
        step={0}
        destination={form.destination}
        currency={form.currency}
        budget={step.budget}
        spent={
          chosen ? [{ label: "Travel", amount: chosen.option.fareHigh }] : []
        }
      />

      <div className="space-y-1.5">
        <h2 className="heading-3">How will you get there?</h2>
        <p className="text-sm text-ink-soft">
          From {form.origin.split(",")[0]} to {form.destination.split(",")[0]}{" "}
          and back, for {form.travelers}{" "}
          {form.travelers === 1 ? "person" : "people"}. Pick one; Voyager plans
          the stay and the days around it.
        </p>
      </div>

      {step.impossible && (
        <div className="mt-4 rounded-xl border border-brick-600/30 bg-brick-50/60 p-4">
          <p className="flex items-start gap-2 text-sm">
            <CircleSlash
              className="mt-0.5 size-4 shrink-0 text-brick-700"
              aria-hidden
            />
            <span>
              <span className="font-semibold">
                No way there fits {money(step.budget ?? 0)}.
              </span>{" "}
              Even the cheapest comes to about {money(cheapest)} with the
              cheapest stay and frugal days. Voyager won&apos;t draft a plan it
              knows is over your budget.
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                onLeave({ budget: String(roundBudgetUp(cheapest)) })
              }
            >
              Raise the budget to {money(roundBudgetUp(cheapest))}
            </Button>
            {form.stayType === "hotel" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLeave({ stayType: "budget" })}
              >
                Try budget stays
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="mt-5">
        <TravelOptions
          travel={travel}
          currency={form.currency}
          selectedId={selected}
          onSelect={(option) => setSelected(option.id)}
          isDisabled={(option) => byId.get(option.id)?.fits === false}
          fitsBudget={(option) => byId.get(option.id)?.fits ?? undefined}
          aside={(option) => {
            const choice = byId.get(option.id);
            if (choice?.minimum === null || !choice || step.budget === null) {
              return null;
            }
            const spare = step.budget - choice.minimum;
            // Under a tenth of the budget to spare even at the leanest.
            const tight = choice.fits && spare < step.budget * 0.1;
            return (
              <span
                className={cn(
                  "block text-xs",
                  tight ? "font-medium text-gold-700" : "text-ink-soft",
                )}
              >
                At the leanest, the whole trip is {money(choice.minimum)}
                {choice.fits
                  ? tight
                    ? `: tight, only ${money(spare)} to spare`
                    : `, with up to ${money(spare)} to spare`
                  : ""}
              </span>
            );
          }}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onLeave()}
          disabled={busy}
        >
          Change my details
        </Button>
        <Button
          onClick={() => selected && onChoose(selected)}
          disabled={!chosen || chosen.fits === false}
          loading={busy}
        >
          Continue{chosen ? `: ${chosen.option.title}` : ""}
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
