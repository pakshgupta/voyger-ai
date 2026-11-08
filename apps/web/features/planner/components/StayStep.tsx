"use client";

import { ArrowLeft, ArrowRight, MapPin, Sparkles, Star } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import { FAR_FROM_CENTRE_KM } from "../lib/plan";
import type { PlannerFormValues } from "../schema";
import type { StayChoice, StayStep as Step } from "../types";
import { StepHeader } from "./StepHeader";
import { VenuePhoto } from "./VenuePhoto";

const VOYAGER = "voyager";

const KIND: Record<NonNullable<StayChoice["category"]>, string> = {
  hotel: "Hotel",
  hostel: "Hostel",
  guest_house: "Homestay / guest house",
};

/**
 * Step 2 of the guided planner: where to stay. Each stay shows its price
 * for every night and what it leaves for meals, tickets and getting around;
 * one that leaves too little can't be chosen. Or let Voyager choose.
 */
export function StayStep({
  step,
  form,
  busy,
  onChoose,
  onLeave,
}: {
  step: Step;
  form: PlannerFormValues;
  busy: boolean;
  /** A hotel id, or null to let Voyager choose. */
  onChoose: (hotelId: string | null) => void;
  onLeave: (patch?: Partial<PlannerFormValues>) => void;
}) {
  const money = (n: number) => formatMoney(n, form.currency);
  const [selected, setSelected] = useState<string>(step.suggestedId ?? VOYAGER);
  const chosen = step.choices.find((c) => c.id === selected);
  const nights = `${step.nights} ${step.nights === 1 ? "night" : "nights"}`;

  const spent = [
    ...(step.travel ? [{ label: "Travel", amount: step.travel.fareHigh }] : []),
    ...(chosen?.stay !== undefined
      ? [{ label: "Stay", amount: chosen.stay }]
      : []),
  ];

  // Stays that leave too little for the days are kept out of the way.
  const available = step.choices.filter((c) => c.fits !== false);
  const over = step.choices.filter((c) => c.fits === false);

  const renderChoice = (choice: StayChoice) => {
    const on = selected === choice.id;
    const blocked = choice.fits === false;

    return (
      <li key={choice.id}>
        <button
          type="button"
          aria-pressed={on}
          disabled={blocked}
          onClick={() => setSelected(choice.id)}
          className={cn(
            "flex h-full w-full gap-3 rounded-xl border p-2.5 text-left transition-colors",
            on
              ? "border-ocean-600 bg-ocean-50/60"
              : "border-line bg-card hover:bg-paper",
            blocked && "cursor-not-allowed opacity-55 hover:bg-card",
          )}
        >
          <VenuePhoto
            src={choice.photoUrl}
            kind="hotel"
            className="size-16 shrink-0 rounded-lg"
          />
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="flex items-start justify-between gap-2">
              <span className="truncate text-sm font-semibold">
                {choice.name}
              </span>
              {choice.id === step.suggestedId && (
                <span className="shrink-0 rounded bg-sunset-50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-sunset-700">
                  Voyager&apos;s pick
                </span>
              )}
            </span>
            <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
              {choice.category && <span>{KIND[choice.category]}</span>}
              {choice.rating !== undefined && (
                <span className="inline-flex items-center gap-0.5">
                  <Star
                    className="size-3 fill-current text-gold-700"
                    aria-hidden
                  />
                  {choice.rating.toFixed(1)}
                </span>
              )}
              {choice.centreKm !== undefined && (
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5",
                    choice.centreKm > FAR_FROM_CENTRE_KM && "text-sunset-700",
                  )}
                >
                  <MapPin className="size-3" aria-hidden />
                  {choice.centreKm} km from the centre
                </span>
              )}
            </span>
            {choice.stay !== undefined ? (
              <span className="block text-xs">
                <span className="font-semibold tabular-nums">
                  {money(choice.stay)}
                </span>{" "}
                <span className="text-ink-soft">
                  ({money(choice.nightly ?? 0)} a night)
                </span>
              </span>
            ) : (
              <span className="block text-xs text-ink-soft">
                No listed price; Voyager will estimate it
              </span>
            )}
            {choice.leftForDays !== undefined && (
              <span
                className={cn(
                  "block text-xs",
                  blocked ? "font-medium text-brick-700" : "text-moss-700",
                )}
              >
                {blocked
                  ? "Leaves too little for the days"
                  : `Leaves ${money(choice.leftForDays)} · about ${money(choice.perPersonPerDay ?? 0)} a person a day`}
              </span>
            )}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-3xl">
      <StepHeader
        step={1}
        destination={form.destination}
        currency={form.currency}
        budget={step.budget}
        spent={spent}
      />

      <div className="space-y-1.5">
        <h2 className="heading-3">Where would you like to stay?</h2>
        <p className="text-sm text-ink-soft">
          {step.travel ? `Getting there: ${step.travel.title}. ` : ""}
          Prices are for {nights}, for your group. The days are planned around
          where you stay.
        </p>
      </div>

      <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
        <li className="sm:col-span-2">
          <button
            type="button"
            aria-pressed={selected === VOYAGER}
            onClick={() => setSelected(VOYAGER)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
              selected === VOYAGER
                ? "border-ocean-600 bg-ocean-50/60"
                : "border-line bg-card hover:bg-paper",
            )}
          >
            <Sparkles className="size-4 shrink-0 text-ocean-700" aria-hidden />
            <span>
              <span className="block text-sm font-semibold">
                Let Voyager choose
              </span>
              <span className="block text-xs text-ink-soft">
                The best-rated stay that leaves a sensible amount for the days.
              </span>
            </span>
          </button>
        </li>

        {available.map(renderChoice)}
      </ul>

      {over.length > 0 && (
        <details className="group mt-3">
          <summary className="cursor-pointer text-sm font-medium text-ink-soft hover:text-foreground">
            {over.length} more {over.length === 1 ? "stay is" : "stays are"}{" "}
            over your budget
          </summary>
          <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {over.map(renderChoice)}
          </ul>
        </details>
      )}

      <p className="caption mt-3">
        Hotel prices are listings converted at today&apos;s rate, not quotes.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onLeave()}
          disabled={busy}
        >
          <ArrowLeft /> Change my details
        </Button>
        <Button
          onClick={() => onChoose(selected === VOYAGER ? null : selected)}
          disabled={chosen?.fits === false}
          loading={busy}
        >
          Plan my days
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
