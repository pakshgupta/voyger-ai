"use client";

import {
  ArrowRight,
  MousePointerClick,
  RefreshCw,
  Sparkles,
  User,
} from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import type { PlanFigures } from "../lib/picks";
import { VenuePhoto } from "./VenuePhoto";

/** Voyager's side is drawn in sunset (AI), the traveler's in ocean. */
const SIDE = {
  voyager: { bar: "bg-sunset-500", text: "text-sunset-700", label: "Voyager" },
  you: { bar: "bg-ocean-600", text: "text-ocean-700", label: "Your picks" },
} as const;

function Legend() {
  return (
    <div className="flex flex-wrap gap-4 text-sm font-semibold">
      <span className="inline-flex items-center gap-2">
        <span
          aria-hidden
          className={cn("size-3 rounded-full", SIDE.voyager.bar)}
        />
        Voyager&rsquo;s plan
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className={cn("size-3 rounded-full", SIDE.you.bar)} />
        With your picks
      </span>
    </div>
  );
}

/** Two bars on a shared scale: Voyager on top, the traveler below. */
function MetricRow({
  label,
  voyager,
  you,
  max,
  format,
  better,
}: {
  label: string;
  voyager?: number;
  you?: number;
  /** Full-width value; defaults to the larger of the two. */
  max?: number;
  format: (value: number) => string;
  /** Which direction is better, to highlight the winner. */
  better?: "higher" | "lower";
}) {
  const scale = max ?? Math.max(voyager ?? 0, you ?? 0, 1);
  const winner =
    better && voyager !== undefined && you !== undefined && voyager !== you
      ? (better === "higher") === you > voyager
        ? "you"
        : "voyager"
      : null;

  const bar = (side: "voyager" | "you", value?: number) => (
    <div className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3">
      <span className={cn("text-xs font-semibold", SIDE[side].text)}>
        {SIDE[side].label}
      </span>
      <span
        aria-hidden
        className="h-2.5 overflow-hidden rounded-full bg-paper-deep"
      >
        <span
          className={cn(
            "block h-full rounded-full transition-[width] duration-700 ease-out",
            SIDE[side].bar,
          )}
          style={{
            width: `${value ? Math.max(3, (value / scale) * 100) : 0}%`,
          }}
        />
      </span>
      <span
        className={cn(
          "min-w-16 text-right text-sm tabular-nums",
          winner === side ? "font-semibold" : "text-ink-soft",
        )}
      >
        {value === undefined ? "—" : format(value)}
      </span>
    </div>
  );

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold">{label}</p>
      {bar("voyager", voyager)}
      {bar("you", you)}
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6">
      <h3 className="heading-3">{title}</h3>
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

function StayCard({
  side,
  figures,
  currency,
  same,
}: {
  side: "voyager" | "you";
  figures: PlanFigures;
  currency: string;
  same: boolean;
}) {
  const hotel = figures.hotel;
  const Icon = side === "voyager" ? Sparkles : User;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border",
        side === "voyager" ? "border-sunset-200" : "border-ocean-200",
      )}
    >
      <div className="relative aspect-[4/3] bg-paper-deep sm:aspect-[16/9]">
        <VenuePhoto src={hotel?.photoUrl} kind="hotel" className="size-full" />
        <span
          className={cn(
            "absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white shadow-soft",
            SIDE[side].bar,
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {side === "voyager" ? "Voyager chose" : "You chose"}
        </span>
      </div>
      <div className="p-3.5">
        <p className="font-display text-base font-semibold leading-snug sm:text-lg">
          {hotel?.name ?? "No hotel chosen"}
        </p>
        <p className="caption mt-1">
          {same
            ? "Same as Voyager"
            : figures.stayCost
              ? `About ${formatMoney(figures.stayCost, currency)} for the stay`
              : hotel
                ? "No listed price"
                : side === "you"
                  ? "Pick one under “Where to stay”"
                  : "Voyager didn't name a hotel"}
        </p>
      </div>
    </div>
  );
}

/** Stacked bar of what the trip costs, with the budget marked. */
function CostBar({
  side,
  figures,
  currency,
  scale,
  budget,
}: {
  side: "voyager" | "you";
  figures: PlanFigures;
  currency: string;
  scale: number;
  budget: number | null;
}) {
  const stay = figures.stayCost ?? 0;
  const rest = figures.activitiesCost;
  const total = stay + rest;
  const pct = (value: number) => `${(value / scale) * 100}%`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn("text-sm font-semibold", SIDE[side].text)}>
          {side === "voyager" ? "Voyager's plan" : "With your picks"}
        </span>
        <span className="font-display text-lg font-semibold tabular-nums">
          {formatMoney(total, currency)}
        </span>
      </div>
      <div className="relative">
        <div
          aria-hidden
          className="flex h-4 overflow-hidden rounded-full bg-paper-deep"
        >
          <span
            className="h-full bg-ocean-500 transition-[width] duration-700 ease-out"
            style={{ width: pct(stay) }}
          />
          <span
            className="h-full bg-lagoon-500 transition-[width] duration-700 ease-out"
            style={{ width: pct(rest) }}
          />
        </div>
        {budget ? (
          <span
            aria-hidden
            className="absolute -top-1 h-6 w-0.5 rounded bg-ink"
            style={{ left: pct(budget) }}
          />
        ) : null}
      </div>
      <p className="sr-only">
        Stay {formatMoney(stay, currency)}, activities and meals{" "}
        {formatMoney(rest, currency)}.
      </p>
    </div>
  );
}

const stars = (value: number) => value.toFixed(1);

export function ComparePanel({
  voyager,
  you,
  currency,
  budget,
  pickTotal,
  changed,
  canRebuild,
  busy,
  onRebuild,
}: {
  voyager: PlanFigures;
  you: PlanFigures;
  currency: string;
  budget: number | null;
  /** How many venues the traveler picked. */
  pickTotal: number;
  /** The picks add or change something Voyager chose. */
  changed: boolean;
  canRebuild: boolean;
  busy: boolean;
  onRebuild: () => void;
}) {
  if (pickTotal === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-8 text-center">
        <MousePointerClick
          className="mx-auto size-8 text-ocean-600"
          aria-hidden
        />
        <h3 className="heading-3 mt-3">Make it yours</h3>
        <p className="mx-auto mt-1 max-w-md text-ink-soft">
          Pick a hotel, restaurants or places in the other tabs. You&rsquo;ll
          see them side by side with Voyager&rsquo;s choices here, and can
          rebuild the days around them.
        </p>
      </div>
    );
  }

  const money = (value: number) => formatMoney(value, currency);
  const total = (f: PlanFigures) => (f.stayCost ?? 0) + f.activitiesCost;
  const costScale = Math.max(total(voyager), total(you), budget ?? 0, 1);
  const sameHotel = voyager.hotel?.id === you.hotel?.id;
  const hasStayPrice =
    voyager.stayCost !== undefined || you.stayCost !== undefined;

  return (
    <div className="space-y-5">
      <Legend />

      <Card title="Where you stay">
        <div className="grid grid-cols-2 gap-3">
          <StayCard
            side="voyager"
            figures={voyager}
            currency={currency}
            same={false}
          />
          <StayCard
            side="you"
            figures={you}
            currency={currency}
            same={sameHotel}
          />
        </div>
        {!sameHotel && (
          <div className="space-y-4">
            <MetricRow
              label="Guest rating"
              voyager={voyager.hotel?.rating}
              you={you.hotel?.rating}
              max={5}
              format={stars}
              better="higher"
            />
            <MetricRow
              label="Reviews"
              voyager={voyager.hotel?.reviewCount}
              you={you.hotel?.reviewCount}
              format={(v) => v.toLocaleString()}
              better="higher"
            />
            <MetricRow
              label="Price a night"
              voyager={voyager.hotel?.nightlyPrice}
              you={you.hotel?.nightlyPrice}
              format={money}
              better="lower"
            />
          </div>
        )}
      </Card>

      <Card title="What it adds up to">
        <CostBar
          side="voyager"
          figures={voyager}
          currency={currency}
          scale={costScale}
          budget={budget}
        />
        <CostBar
          side="you"
          figures={you}
          currency={currency}
          scale={costScale}
          budget={budget}
        />
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-full bg-ocean-500" />
            Stay{hasStayPrice ? "" : " (no listed prices)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-full bg-lagoon-500" />
            Activities and meals
          </span>
          {budget ? (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-3 w-0.5 rounded bg-ink" />
              Your budget, {money(budget)}
            </span>
          ) : null}
        </div>
        <p className="caption">
          Estimates from listed prices and the itinerary. Flights aren&rsquo;t
          included, and activity costs update when the plan is rebuilt.
        </p>
      </Card>

      <Card title="Food and sights">
        <MetricRow
          label="Restaurants in the plan"
          voyager={voyager.restaurants.length}
          you={you.restaurants.length}
          format={String}
        />
        <MetricRow
          label="Average restaurant rating"
          voyager={voyager.avgRestaurantRating}
          you={you.avgRestaurantRating}
          max={5}
          format={stars}
          better="higher"
        />
        <MetricRow
          label="Places to see"
          voyager={voyager.places.length}
          you={you.places.length}
          format={String}
        />
        <MetricRow
          label="Average place rating"
          voyager={voyager.avgPlaceRating}
          you={you.avgPlaceRating}
          max={5}
          format={stars}
          better="higher"
        />
      </Card>

      <section className="rounded-2xl bg-ocean-800 p-5 text-white shadow-card sm:p-6">
        <h3 className="font-display text-xl font-semibold">
          {changed
            ? "Rebuild the days around your picks?"
            : "Your picks match Voyager's"}
        </h3>
        <p className="mt-1 text-white/80">
          {changed
            ? "Voyager will keep what works, fit your choices in where they make sense, and re-plan the route. Nothing is booked."
            : "Pick something different to see how the plan would change."}
        </p>
        {changed && (
          <Button
            variant="accent"
            size="lg"
            className="mt-4"
            onClick={onRebuild}
            disabled={busy || !canRebuild}
          >
            <RefreshCw /> Rebuild my plan <ArrowRight />
          </Button>
        )}
        {changed && !canRebuild && (
          <p className="mt-2 text-sm text-white/80">
            You&rsquo;ve used every revision for this plan.
          </p>
        )}
      </section>
    </div>
  );
}
