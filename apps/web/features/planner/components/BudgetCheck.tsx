"use client";

import { addDays, format, parseISO } from "date-fns";
import {
  AlertTriangle,
  CalendarMinus,
  CheckCircle2,
  Info,
  TentTree,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney, inLocal } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import { daysThatFit, farNote, roundBudgetUp } from "../lib/plan";
import type { PlannerFormValues, StayType } from "../schema";
import type { HotelOption, LocalCurrency } from "../types";

/** Same rules as the API (tripPlanning/options/budget.ts). */
const STAY_SHARE = 0.5;
/** The budget is a ceiling: nothing over it counts as fitting. */
const TOLERANCE = 1;

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/**
 * The plan against the traveler's budget, stay included: a bar of what the
 * stay, getting there and the rest cost, plain words when it doesn't fit, and
 * one-click ways to make it fit.
 */
export function BudgetCheck({
  budget,
  currency,
  startDate,
  days,
  nights,
  travelCost,
  activitiesCost,
  hotel,
  hotels,
  onChooseHotel,
  onAdjust,
  local,
  estimatedNightly,
  stayType,
}: {
  budget: number;
  currency: string;
  startDate: string;
  days: number;
  nights: number;
  /** Getting there and back. */
  travelCost: number;
  /** Meals and activities, without getting there. */
  activitiesCost: number;
  /** The hotel the plan (with the traveler's picks) uses. */
  hotel?: HotelOption;
  hotels: HotelOption[];
  onChooseHotel: (id: string) => void;
  /** Plans again with these details changed. */
  onAdjust: (patch: Partial<PlannerFormValues>) => void;
  /** The destination's currency, to show the total in local money too. */
  local?: LocalCurrency;
  /** Voyager's estimate of a night, for a stay without a listed price. */
  estimatedNightly?: number | null;
  stayType: StayType;
}) {
  const money = (n: number) => formatMoney(n, currency);
  const noStay = stayType === "none";
  const listedStay = hotel?.nightlyPrice ? hotel.nightlyPrice * nights : undefined;
  const estimatedStay =
    !listedStay && hotel && estimatedNightly ? estimatedNightly * nights : undefined;
  const stay = noStay ? undefined : (listedStay ?? estimatedStay);
  const total = (stay ?? 0) + travelCost + activitiesCost;
  const over = total > budget * TOLERANCE;
  // Within the tolerance but above the number the traveler gave: say so.
  const justOver = !over && total > budget;

  const others = hotels
    .filter((h) => h.nightlyPrice && h.id !== hotel?.id)
    .map((h) => ({ hotel: h, stay: h.nightlyPrice! * nights }))
    .sort((a, b) => a.stay - b.stay);
  const fitting = others.filter((p) => p.stay <= budget * STAY_SHARE);
  const stayTooDear =
    !noStay && stay !== undefined && stay > budget * STAY_SHARE;
  // The plan's own stay counts too: it may already be the cheapest.
  const cheapestOther = others[0];
  const alreadyCheapest =
    stay !== undefined && (!cheapestOther || stay <= cheapestOther.stay);

  // Ways to make it fit, each a fresh plan.
  const fitDays = daysThatFit({
    budget,
    travelCost,
    nightly: stay !== undefined ? stay / nights : 0,
    daily: activitiesCost / days,
  });
  const fixes = over
    ? [
        stayTooDear &&
          stayType === "hotel" && {
            key: "budget-stay",
            Icon: TentTree,
            label: "Plan with a budget stay",
            hint: "Hostels, homestays and guest houses",
            patch: { stayType: "budget" as const },
          },
        fitDays !== null &&
          fitDays < days && {
            key: "shorter",
            Icon: CalendarMinus,
            label: `Shorten to ${plural(fitDays, "day")}`,
            hint: `About what ${money(budget)} covers`,
            patch: {
              endDate: format(
                addDays(parseISO(startDate), fitDays - 1),
                "yyyy-MM-dd",
              ),
            },
          },
        {
          key: "budget",
          Icon: Wallet,
          label: `Raise the budget to ${money(roundBudgetUp(total))}`,
          hint: "Keep the trip as it is",
          patch: { budget: String(roundBudgetUp(total)) },
        },
      ].filter((fix) => Boolean(fix)) as {
        key: string;
        Icon: typeof Wallet;
        label: string;
        hint: string;
        patch: Partial<PlannerFormValues>;
      }[]
    : [];

  const scale = Math.max(total, budget) * 1.05;
  const pct = (n: number) => `${(n / scale) * 100}%`;
  const rest = travelCost > 0 ? "meals and activities" : "getting there, meals and activities";
  const breakdown = [
    noStay
      ? null
      : stay !== undefined
        ? `${money(stay)} for ${hotel!.name}${estimatedStay ? " (Voyager's estimate: it doesn't list a price)" : ""}`
        : null,
    travelCost > 0 ? `${money(travelCost)} for getting there and back` : null,
    `${money(activitiesCost)} for ${rest}`,
  ].filter(Boolean);
  const stayNote = noStay
    ? " No stay to book."
    : stay === undefined
      ? hotel
        ? ` ${hotel.name} doesn't list a price, so the stay isn't counted.`
        : " No place to stay is chosen yet."
      : "";

  return (
    <section
      aria-labelledby="budget-heading"
      className={cn(
        "rounded-2xl border p-5 sm:p-6",
        over ? "border-sunset-300 bg-sunset-50/60" : "border-line bg-card",
      )}
    >
      <div className="flex items-start gap-3">
        {over ? (
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-sunset-700" aria-hidden />
        ) : justOver ? (
          <Info className="mt-0.5 size-5 shrink-0 text-gold-700" aria-hidden />
        ) : (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-moss-600" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <h2 id="budget-heading" className="heading-3">
            {over
              ? `About ${money(total - budget)} over your ${money(budget)} budget`
              : justOver
                ? `Just over your ${money(budget)} budget, by about ${money(total - budget)}`
                : `Fits your ${money(budget)} budget, with about ${money(budget - total)} to spare`}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            About {money(total)}
            {inLocal(total, local)} for {plural(nights, "night")}:{" "}
            {breakdown.join(", ")}.{stayNote}
          </p>
        </div>
      </div>

      {/* Stay, getting there and the rest, against the budget line. */}
      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
        {stay !== undefined && (
          <span className="absolute inset-y-0 left-0 bg-ocean-600" style={{ width: pct(stay) }} />
        )}
        {travelCost > 0 && (
          <span
            className="absolute inset-y-0 bg-gold-300"
            style={{ left: pct(stay ?? 0), width: pct(travelCost) }}
          />
        )}
        <span
          className="absolute inset-y-0 bg-sunset-400"
          style={{ left: pct((stay ?? 0) + travelCost), width: pct(activitiesCost) }}
        />
        <span
          className="absolute inset-y-[-2px] w-0.5 bg-foreground"
          style={{ left: pct(budget) }}
        />
      </div>
      <p className="caption mt-1.5 flex flex-wrap gap-x-4">
        {stay !== undefined && (
          <span>
            <span className="mr-1 inline-block size-2 rounded-full bg-ocean-600" aria-hidden />
            Stay
          </span>
        )}
        {travelCost > 0 && (
          <span>
            <span className="mr-1 inline-block size-2 rounded-full bg-gold-300" aria-hidden />
            Getting there
          </span>
        )}
        <span>
          <span className="mr-1 inline-block size-2 rounded-full bg-sunset-400" aria-hidden />
          {travelCost > 0 ? "Meals and activities" : "Getting there, meals and activities"}
        </span>
        <span>| Your budget</span>
      </p>

      {over && stayTooDear && fitting.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Stays that fit your budget</p>
          <ul className="mt-2 space-y-2">
            {fitting.slice(0, 3).map(({ hotel: h, stay: s }) => (
              <li
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card px-4 py-2.5"
              >
                <span className="text-sm">
                  <span className="font-semibold">{h.name}</span>
                  {h.rating ? ` · ${h.rating.toFixed(1)}★` : ""}
                  {farNote(h.centreKm).replace(", ", " · ")} · {money(s)} for{" "}
                  {plural(nights, "night")}
                </span>
                <Button size="xs" variant="outline" onClick={() => onChooseHotel(h.id)}>
                  Use this
                </Button>
              </li>
            ))}
          </ul>
          <p className="caption mt-2">
            Picking one adds it to your picks; rebuild the plan to use it.
          </p>
        </div>
      )}

      {over && stayTooDear && !fitting.length && (
        <p className="mt-4 text-sm text-foreground">
          {alreadyCheapest
            ? `${hotel!.name} is already the cheapest listed hotel, at ${money(stay!)} for ${plural(nights, "night")}${farNote(hotel!.centreKm)}.`
            : `The cheapest listed hotel, ${cheapestOther!.hotel.name}${farNote(cheapestOther!.hotel.centreKm)}, costs ${money(cheapestOther!.stay)} for ${plural(nights, "night")}.`}{" "}
          No hotel fits {money(budget)} for this trip.
        </p>
      )}

      {over && !stayTooDear && (
        <p className="mt-4 text-sm text-foreground">
          The stay fits; it&apos;s {travelCost > 0 ? "getting there, the meals and activities" : "the meals and activities"}.
          Rebuilding with cheaper restaurants or free sights in your picks will bring it down.
        </p>
      )}

      {fixes.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Make it fit</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {fixes.map(({ key, Icon, label, hint, patch }) => (
              <Button
                key={key}
                variant="outline"
                onClick={() => onAdjust(patch)}
                className="h-auto flex-col items-start gap-0 rounded-2xl px-4 py-2.5 text-left"
              >
                <span className="flex items-center gap-1.5 font-semibold">
                  <Icon className="size-4" aria-hidden /> {label}
                </span>
                <span className="text-xs font-normal text-ink-soft">{hint}</span>
              </Button>
            ))}
          </div>
          <p className="caption mt-2">
            Each one plans the trip again with that change; this draft is replaced.
          </p>
        </div>
      )}

      <p className="caption mt-3 inline-flex items-center gap-1.5">
        <Wallet className="size-3.5" aria-hidden />
        Travel is counted at the high end of Voyager&apos;s fare estimate. Hotel
        prices are listings converted at today&apos;s rate, not quotes. Check
        before you book.
      </p>
    </section>
  );
}
