"use client";

import { addDays, format, parseISO } from "date-fns";
import {
  AlertTriangle,
  CalendarMinus,
  Sparkles,
  TentTree,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/features/trip/lib/itinerary";

import { farNote, roundBudgetUp } from "../lib/plan";
import type { PlannerFormValues } from "../schema";
import type { BudgetWarning } from "../types";

/** Same as the API (tripPlanning/options/budget.ts). */
const STAY_SHARE = 0.5;

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/**
 * Shown before any plan is drafted, when the budget can't cover even the
 * cheapest stay: ways to make it fit, or plan anyway.
 */
export function BudgetGate({
  warning,
  form,
  onChange,
  onPlanAnyway,
}: {
  warning: BudgetWarning;
  form: PlannerFormValues;
  /** Plans again with these details changed; no patch goes back to the form. */
  onChange: (patch?: Partial<PlannerFormValues>) => void;
  onPlanAnyway: () => void;
}) {
  const money = (n: number) => formatMoney(n, form.currency);
  const { budget, nights, days, cheapest } = warning;

  // Nights of the cheapest stay that leave half the budget for the rest.
  const fitDays = Math.floor((budget * STAY_SHARE) / cheapest.nightly) + 1;
  const neededBudget = roundBudgetUp(cheapest.stay / STAY_SHARE);

  const fixes: {
    key: string;
    Icon: LucideIcon;
    label: string;
    hint: string;
    patch: Partial<PlannerFormValues>;
  }[] = [
    ...(warning.stayType === "hotel"
      ? [
          {
            key: "budget-stay",
            Icon: TentTree,
            label: "Plan with a budget stay",
            hint: "Hostels, homestays and guest houses cost far less",
            patch: { stayType: "budget" as const },
          },
        ]
      : []),
    ...(fitDays >= 2 && fitDays < days
      ? [
          {
            key: "shorter",
            Icon: CalendarMinus,
            label: `Shorten to ${plural(fitDays, "day")}`,
            hint: `About what ${money(budget)} covers`,
            patch: {
              endDate: format(
                addDays(parseISO(form.startDate), fitDays - 1),
                "yyyy-MM-dd",
              ),
            },
          },
        ]
      : []),
    {
      key: "budget",
      Icon: Wallet,
      label: `Raise the budget to ${money(neededBudget)}`,
      hint: "Keep the dates and the stay",
      patch: { budget: String(neededBudget) },
    },
  ];

  const share = cheapest.stay / budget;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-3xl border border-sunset-300 bg-sunset-50/60 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-1 size-5 shrink-0 text-sunset-700" aria-hidden />
          <div className="space-y-2">
            <h2 className="heading-3">
              {money(budget)} won&apos;t cover this trip
            </h2>
            <p className="text-sm text-ink-soft">
              The cheapest {warning.stayType === "hotel" ? "hotel" : "stay"} we
              found, {cheapest.name}
              {farNote(cheapest.centreKm)}, costs {money(cheapest.stay)} for{" "}
              {plural(nights, "night")}
              {share >= 1
                ? ", more than your whole budget"
                : `, ${Math.round(share * 100)}% of your budget`}
              , before getting there, meals and activities. Voyager hasn&apos;t
              drafted anything yet.
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm font-semibold">Make it fit</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {fixes.map(({ key, Icon, label, hint, patch }) => (
            <Button
              key={key}
              variant="outline"
              onClick={() => onChange(patch)}
              className="h-auto flex-col items-start gap-0 rounded-2xl px-4 py-3 text-left whitespace-normal"
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <Icon className="size-4" aria-hidden /> {label}
              </span>
              <span className="text-xs font-normal text-ink-soft">{hint}</span>
            </Button>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="accent" onClick={onPlanAnyway}>
          <Sparkles /> Plan anyway
        </Button>
        <Button variant="ghost" onClick={() => onChange()}>
          Edit my details
        </Button>
        <p className="caption">
          Planning anyway gives the cheapest version, but it will be over budget.
        </p>
      </div>
    </div>
  );
}
