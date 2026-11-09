"use client";

import {
  Bus,
  Car,
  CarTaxiFront,
  Plane,
  Ship,
  TrainFront,
  Footprints,
  type LucideIcon,
} from "lucide-react";

import type { ReactNode } from "react";

import { formatMoney } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import type { GettingThere, TravelLeg, TravelOption } from "../types";

const LEG_ICONS: Record<TravelLeg["mode"], LucideIcon> = {
  flight: Plane,
  train: TrainFront,
  bus: Bus,
  cab: CarTaxiFront,
  shared_taxi: CarTaxiFront,
  own_vehicle: Car,
  ferry: Ship,
  local: Footprints,
};

const RAIL_CLASS: Record<NonNullable<TravelLeg["railClass"]>, string> = {
  SL: "Sleeper",
  CC: "AC Chair Car",
  "3A": "3AC",
  "2A": "2AC",
  "1A": "1AC",
};

const hours = (h: number) =>
  h < 1 ? `${Math.round(h * 60)} min` : `${Math.round(h * 10) / 10} h`;

/** "₹8,000–12,000" in the trip currency. */
export function fareRange(option: TravelOption, currency: string) {
  return `${formatMoney(option.fareLow, currency)}–${formatMoney(option.fareHigh, currency).replace(/^[^\d]+/, "")}`;
}

/**
 * The ways there and back, as compact selectable rows. Fares are Voyager's
 * estimates for the whole group, round trip, and are labelled as such.
 */
export function TravelOptions({
  travel,
  currency,
  selectedId,
  onSelect,
  fitsBudget,
  selectedLabel,
  isDisabled,
  aside,
}: {
  travel: GettingThere;
  currency: string;
  /** The option the plan is built around. */
  selectedId?: string | null;
  /** Makes the rows choosable. */
  onSelect?: (option: TravelOption) => void;
  /** Marks which options fit, when known. */
  fitsBudget?: (option: TravelOption) => boolean | undefined;
  /** Label for the selected row instead of "Voyager's pick" on the pick. */
  selectedLabel?: string;
  /** Rows that can't be chosen (they don't fit the budget). */
  isDisabled?: (option: TravelOption) => boolean;
  /** Extra line under a row, e.g. what the whole trip comes to. */
  aside?: (option: TravelOption) => ReactNode;
}) {
  if (!travel.items.length) {
    return travel.note ? <p className="caption">{travel.note}</p> : null;
  }

  const chosen = selectedId ?? travel.chosenId;

  return (
    <div className="space-y-3">
      {travel.headline && (
        <p className="text-sm text-ink-soft">{travel.headline}</p>
      )}

      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {travel.items.map((option) => {
          const selected = option.id === chosen;
          const fits = fitsBudget?.(option);
          const disabled = isDisabled?.(option) ?? false;
          const Row = onSelect ? "button" : "div";

          return (
            <li key={option.id}>
              <Row
                {...(onSelect && {
                  type: "button" as const,
                  onClick: () => onSelect(option),
                  "aria-pressed": selected,
                  disabled,
                })}
                className={cn(
                  "flex w-full items-start gap-3 px-4 py-3 text-left",
                  onSelect && "transition-colors hover:bg-paper",
                  disabled &&
                    "cursor-not-allowed opacity-60 hover:bg-transparent",
                  selected && "bg-ocean-50/70",
                )}
              >
                <span
                  className={cn(
                    "mt-1 size-3.5 shrink-0 rounded-full border",
                    selected
                      ? "border-ocean-600 bg-ocean-600 ring-2 ring-ocean-100"
                      : "border-line-strong",
                  )}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-sm font-semibold">
                      {option.title}
                      {selectedLabel
                        ? selected && (
                            <span className="ml-2 rounded bg-paper-deep px-1.5 py-0.5 text-[0.6875rem] font-medium text-ink-soft">
                              {selectedLabel}
                            </span>
                          )
                        : option.recommended && (
                            <span className="ml-2 rounded bg-sunset-50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-sunset-700">
                              Voyager&apos;s pick
                            </span>
                          )}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      ~{fareRange(option, currency)}
                    </span>
                  </span>

                  <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-soft">
                    {option.legs.map((leg, i) => {
                      const Icon = LEG_ICONS[leg.mode];
                      return (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1"
                        >
                          {i > 0 && <span aria-hidden>→</span>}
                          <Icon className="size-3.5" aria-hidden />
                          {leg.to}
                          {leg.hubCode && !leg.to.includes(leg.hubCode) && (
                            <span className="font-mono text-[0.6875rem]">
                              ({leg.hubCode})
                            </span>
                          )}
                          <span className="text-ink-mute">
                            {hours(leg.hours)}
                          </span>
                        </span>
                      );
                    })}
                    <span className="text-ink-mute">
                      · {hours(option.hoursOneWay)} door to door
                    </span>
                  </span>

                  {(option.legs.some((l) => l.note) ||
                    option.caveats.length > 0) && (
                    <span className="block text-xs text-ink-soft">
                      {[
                        ...option.legs.flatMap((l) => (l.note ? [l.note] : [])),
                        ...option.caveats,
                      ]
                        .slice(0, 3)
                        .join(" · ")}
                    </span>
                  )}

                  {option.legs.some((l) => l.fareBasis === "live") && (
                    <span className="block text-xs text-moss-700">
                      Live fares, as airlines are selling them now, for
                      everyone, both ways. They can change until you book.
                    </span>
                  )}

                  {option.legs
                    .filter((l) => l.fareBasis === "railways")
                    .map((l, i) => (
                      <span key={i} className="block text-xs text-moss-700">
                        Train fare from the Indian Railways fare table
                        {l.railClass ? `, ${RAIL_CLASS[l.railClass]}` : ""}
                        {l.fareLow !== undefined && l.fareHigh !== undefined
                          ? `: ${formatMoney(l.fareLow, currency)}–${formatMoney(l.fareHigh, currency).replace(/^[^\d]+/, "")} for everyone, both ways`
                          : ""}
                      </span>
                    ))}

                  {option.flights && option.flights.length > 0 && (
                    <span className="block text-xs text-ink-soft">
                      {option.flights.some((f) => f.price !== undefined)
                        ? "On sale now: "
                        : "Non-stop: "}
                      {option.flights
                        .slice(0, 4)
                        .map(
                          (f) =>
                            `${f.flightNumber ?? f.airline} ${f.departureAt?.slice(11) ?? ""}${
                              f.stops ? ` (${f.stops} stop)` : ""
                            }${
                              f.price !== undefined
                                ? ` · ${formatMoney(f.price, f.currency ?? currency)}`
                                : ""
                            }`,
                        )
                        .join(", ")}
                    </span>
                  )}

                  {aside?.(option)}

                  {fits === false && (
                    <span className="block text-xs font-medium text-brick-700">
                      Doesn&apos;t fit your budget
                    </span>
                  )}
                </span>
              </Row>
            </li>
          );
        })}
      </ul>

      <p className="caption">
        Prices are for your whole group, there and back. Indian train fares
        come from the Railways fare table and flights show live fares when
        they could be found; the rest are Voyager&apos;s estimates. Your budget is checked against the higher
        figure. Check live prices before you book.
      </p>
    </div>
  );
}
