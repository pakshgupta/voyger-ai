"use client";

import { addDays, format, parseISO } from "date-fns";
import {
  CalendarMinus,
  CircleSlash,
  TentTree,
  TrainFront,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/features/trip/lib/itinerary";

import type { PlannerFormValues } from "../schema";
import type {
  Feasibility,
  FeasibilityFix,
  GettingThere,
  TravelOption,
} from "../types";
import { TravelOptions } from "./TravelOptions";

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/**
 * Shown before any plan is drafted, when the budget can't cover even the
 * leanest version of the trip. Voyager says so plainly, shows the sums, and
 * offers changes that would work. There is no "plan anyway": a plan that
 * can't fit would only pretend to.
 */
export function BudgetGate({
  feasibility,
  travel,
  form,
  busy,
  onChange,
  onSwitchTravel,
}: {
  feasibility: Feasibility;
  travel?: GettingThere;
  form: PlannerFormValues;
  busy?: boolean;
  /** Plans again with these details changed; no patch goes back to the form. */
  onChange: (patch?: Partial<PlannerFormValues>) => void;
  /** Carries on with a way there that fits the budget. */
  onSwitchTravel: (travelId: string) => void;
}) {
  const money = (n: number) => formatMoney(n, form.currency);
  const { budget, minimum, shortBy, lines, fixes, nights, days, travelers } =
    feasibility;
  const chosen = travel?.items.find((o) => o.id === feasibility.travelId);

  // Written here rather than taken from the API, to show amounts in the
  // traveler's currency.
  const why = lines.flatMap((line) => {
    if (line.kind === "travel" && line.amount >= budget * 0.4) {
      return [
        `Getting there and back could cost up to ${money(line.amount)}${chosen ? ` (${chosen.title})` : ""}.`,
      ];
    }
    if (line.kind === "stay" && line.amount >= budget * 0.4) {
      return [
        `The cheapest stay we found costs ${money(line.amount)} for ${plural(nights, "night")}.`,
      ];
    }
    return [];
  });
  const detail = (line: Feasibility["lines"][number]) =>
    line.kind === "daily"
      ? `At least ${money(line.amount / (travelers * days))} a person a day, for ${plural(days, "day")}`
      : line.kind === "travel"
        ? `${chosen?.title ?? "As you asked"}, at the high end of Voyager's estimate`
        : line.detail;

  const action = (
    fix: FeasibilityFix,
  ): {
    Icon: LucideIcon;
    label: string;
    hint: string;
    run: () => void;
    primary?: boolean;
  } => {
    switch (fix.kind) {
      case "travel":
        return {
          Icon: TrainFront,
          label: `Go this way instead: ${fix.title}`,
          hint: `The trip then costs at least ${money(fix.minimum)}`,
          run: () => onSwitchTravel(fix.travelId),
          primary: true,
        };
      case "shorter":
        return {
          Icon: CalendarMinus,
          label: `Shorten to ${plural(fix.days, "day")}`,
          hint: `At least ${money(fix.minimum)}`,
          run: () =>
            onChange({
              endDate: format(
                addDays(parseISO(form.startDate), fix.days - 1),
                "yyyy-MM-dd",
              ),
            }),
        };
      case "budget_stay":
        return {
          Icon: TentTree,
          label: "Look at budget stays",
          hint: "Hostels, homestays and guest houses",
          run: () => onChange({ stayType: "budget" }),
        };
      case "raise_budget":
        return {
          Icon: Wallet,
          label: `Raise the budget to ${money(fix.budget)}`,
          hint: "Keep everything else as it is",
          run: () => onChange({ budget: String(fix.budget) }),
        };
    }
  };

  const fitting = new Set(
    fixes.flatMap((f) => (f.kind === "travel" ? [f.travelId] : [])),
  );
  const fitsBudget = (option: TravelOption) =>
    option.id === feasibility.travelId ? false : fitting.has(option.id);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-brick-50 text-brick-700">
            <CircleSlash className="size-4" aria-hidden />
          </span>
          <div className="space-y-1">
            <h2 className="heading-3">
              This trip isn&apos;t possible for {money(budget)}
            </h2>
            <p className="text-sm text-ink-soft">
              {why.join(" ") ||
                "Even the cheapest version costs more than your budget."}{" "}
              Voyager hasn&apos;t drafted anything, because a plan that only
              looks like it fits would let you down later.
            </p>
          </div>
        </div>

        <dl className="mt-5 divide-y divide-line rounded-xl border border-line text-sm">
          {lines.map((line) => (
            <div
              key={line.kind}
              className="flex items-baseline justify-between gap-4 px-4 py-2.5"
            >
              <dt>
                <span className="font-medium">{line.label}</span>
                <span className="block text-xs text-ink-soft">{detail(line)}</span>
              </dt>
              <dd className="tabular-nums">{money(line.amount)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 bg-paper px-4 py-2.5 font-semibold">
            <dt>The least this trip costs</dt>
            <dd className="tabular-nums">{money(minimum)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-brick-700">
            <dt>Over your budget by</dt>
            <dd className="font-semibold tabular-nums">{money(shortBy)}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">What would work</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {fixes.map((fix) => {
            const { Icon, label, hint, run, primary } = action(fix);
            return (
              <button
                key={fix.kind + ("travelId" in fix ? fix.travelId : "")}
                type="button"
                disabled={busy}
                onClick={run}
                className={
                  primary
                    ? "flex items-start gap-2.5 rounded-xl border border-ocean-300 bg-ocean-50/60 px-3.5 py-3 text-left transition-colors hover:bg-ocean-50 disabled:opacity-50"
                    : "flex items-start gap-2.5 rounded-xl border border-line bg-card px-3.5 py-3 text-left transition-colors hover:bg-paper disabled:opacity-50"
                }
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-ocean-700" aria-hidden />
                <span>
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-ink-soft">{hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {travel && travel.items.length > 1 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Ways to get there</h3>
          <TravelOptions
            travel={travel}
            currency={form.currency}
            selectedId={feasibility.travelId}
            fitsBudget={fitsBudget}
            selectedLabel="What you asked for"
          />
        </section>
      )}

      <Button variant="ghost" size="sm" onClick={() => onChange()}>
        Edit my details
      </Button>
    </div>
  );
}
