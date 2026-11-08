"use client";

import {
  CalendarDays,
  CloudSun,
  MapPin,
  Route,
  Users,
  Wallet,
} from "lucide-react";
import { useState } from "react";

import { formatMoney } from "@/features/trip/lib/itinerary";
import { formatDateRange } from "@/features/home/lib/trips";

import { weatherSummary } from "../lib/weather";
import type { Plan, TripOptions, WeatherOutlook } from "../types";

interface TripHeroProps {
  plan: Plan;
  photoUrl?: string;
  startDate: string;
  endDate: string;
  travelers: number;
  currency: string;
  activitiesCost: number;
  /** The recommended hotel for the whole stay, when it lists a price. */
  stayCost?: number;
  /** Getting there and back, when it's costed apart from the activities. */
  travelCost?: number;
  /** "Overnight train to Dehradun, then cab" */
  travelTitle?: string;
  budget: number | null;
  weather?: WeatherOutlook;
  generations: number;
  maxGenerations: number;
  /** Replaces the "Draft N of M" line, e.g. for a saved trip. */
  eyebrow?: string;
  /** Getting there, when the plan knows. */
  journey?: TripOptions["journey"];
}

const MODE_TEXT = {
  own_vehicle: "by car or bike",
  bus: "by bus",
  train: "by train",
  flight: "by air",
  unsure: "",
} as const;

/** The trip at a glance, over a photo of the destination when we have one. */
export function TripHero({
  plan,
  photoUrl,
  startDate,
  endDate,
  travelers,
  currency,
  activitiesCost,
  stayCost,
  travelCost = 0,
  travelTitle,
  budget,
  weather,
  generations,
  maxGenerations,
  eyebrow,
  journey,
}: TripHeroProps) {
  const [failed, setFailed] = useState(false);
  const outlook =
    weather?.status === "ok" ? weatherSummary(weather.items) : null;
  const showPhoto = photoUrl && !failed;

  const facts = [
    { Icon: MapPin, text: plan.destination },
    { Icon: CalendarDays, text: formatDateRange(startDate, endDate) },
    {
      Icon: Users,
      text: `${travelers} ${travelers === 1 ? "traveler" : "travelers"}`,
    },
    journey && {
      Icon: Route,
      text: [
        travelTitle
          ? `From ${journey.from.split(",")[0]}: ${travelTitle}`
          : `From ${journey.from.split(",")[0]} ${MODE_TEXT[journey.mode]}`.trim(),
        journey.straightKm !== null ? `${journey.straightKm} km away` : "",
      ]
        .filter(Boolean)
        .join(", "),
    },
    outlook && {
      Icon: CloudSun,
      text: `${outlook.low}° to ${outlook.high}°${outlook.wetDays ? `, ${outlook.wetDays} wet ${outlook.wetDays === 1 ? "day" : "days"}` : ""}`,
    },
    (activitiesCost > 0 || stayCost || travelCost > 0) && {
      Icon: Wallet,
      // The whole trip, everything in: travel and the stay are the big parts.
      text: `Up to ${formatMoney((stayCost ?? 0) + travelCost + activitiesCost, currency)} for the whole trip${budget ? `, budget ${formatMoney(budget, currency)}` : ""}`,
    },
  ].filter((fact): fact is { Icon: typeof MapPin; text: string } =>
    Boolean(fact),
  );

  return (
    <header className="relative -mx-6 -mt-8 overflow-hidden bg-ocean-900 text-white md:-mt-12 lg:mx-0 lg:mt-0 lg:rounded-3xl">
      {showPhoto ? (
        <img
          src={photoUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-br from-ocean-700 via-ocean-800 to-lagoon-800"
        />
      )}
      {/* Keeps text readable on any photo. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-ocean-900/95 via-ocean-900/60 to-ocean-900/20"
      />

      <div className="relative flex min-h-[19rem] flex-col justify-end gap-4 px-6 pb-7 pt-20 sm:min-h-[22rem] lg:px-10 lg:pb-9">
        <p className="eyebrow text-sunset-200">
          {eyebrow ??
            `Draft ${generations} of ${maxGenerations} · planned by Voyager`}
        </p>
        <h1 className="heading-display max-w-3xl text-white">
          {plan.tripTitle}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-white/85">
          {plan.summary}
        </p>
        <ul className="flex flex-wrap gap-2">
          {facts.map(({ Icon, text }) => (
            <li
              key={text}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur-sm"
            >
              <Icon className="size-4 opacity-90" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
