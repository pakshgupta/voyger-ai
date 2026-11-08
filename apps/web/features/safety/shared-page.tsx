"use client";

import { format, parseISO } from "date-fns";
import { BedDouble, CalendarDays, Landmark, MapPin, Route, Users } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { Logo } from "@/components/brand/Logo";
import { Skeleton } from "@/components/core/Skeleton";
import { useSharedTrip } from "@/queries/safety";

import { EmergencyNumbers } from "./components/EmergencyNumbers";
import { OfficialLinks } from "./components/Guides";

const day = (iso: string) => format(parseISO(iso), "EEE d MMM");

/**
 * `/shared?t=…`: what a traveler's family sees. No sign-in: the private
 * link is the key. Read-only, and only the plan and the numbers.
 */
export default function SharedTripPage() {
  const token = useSearchParams().get("t");
  const shared = useSharedTrip(token);
  const trip = shared.data;

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
          <Logo />
          <span className="text-xs text-ink-soft">Shared trip</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-5 py-8">
        {(!token || shared.isError) && (
          <div className="rounded-xl border border-line bg-card p-6 text-center">
            <h1 className="heading-3">This link isn&apos;t working</h1>
            <p className="mt-1 text-sm text-ink-soft">
              It may have expired or been turned off. Ask for a new one.
            </p>
          </div>
        )}

        {shared.isLoading && <Skeleton className="h-64 rounded-xl" />}

        {trip && (
          <>
            <div className="space-y-3">
              <p className="text-sm text-ink-soft">
                {trip.sharedBy} shared their trip with you
              </p>
              <h1 className="heading-display">{trip.destination}</h1>
              <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-soft">
                <li className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-4" aria-hidden />
                  {day(trip.startDate)} to {day(trip.endDate)}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Users className="size-4" aria-hidden />
                  {trip.travelers} {trip.travelers === 1 ? "traveller" : "travellers"}
                </li>
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {trip.stay && (
                <div className="rounded-xl border border-line bg-card p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                    <BedDouble className="size-4" aria-hidden /> Staying at
                  </p>
                  <p className="mt-1 font-semibold">{trip.stay.name}</p>
                  {trip.stay.mapUrl && (
                    <a
                      href={trip.stay.mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-ocean-700 hover:underline"
                    >
                      <MapPin className="size-3.5" aria-hidden /> On the map
                    </a>
                  )}
                </div>
              )}
              {trip.travel && (
                <div className="rounded-xl border border-line bg-card p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                    <Route className="size-4" aria-hidden /> Getting there
                  </p>
                  <p className="mt-1 font-semibold">{trip.travel.title}</p>
                  <ul className="mt-1 space-y-0.5 text-sm text-ink-soft">
                    {trip.travel.legs.map((leg) => (
                      <li key={leg} className="first-letter:uppercase">
                        {leg}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <EmergencyNumbers
              country={trip.emergency.country}
              numbers={trip.emergency.numbers}
            />

            {trip.consular && (
              <section className="space-y-2">
                <h2 className="flex items-center gap-1.5 text-base font-semibold">
                  <Landmark className="size-4 text-ocean-700" aria-hidden />
                  Indian embassy
                </h2>
                <OfficialLinks links={[trip.consular]} />
              </section>
            )}

            <section aria-labelledby="days-heading" className="space-y-3">
              <h2 id="days-heading" className="text-base font-semibold">
                Day by day
              </h2>
              <ol className="space-y-3">
                {trip.days.map((d) => (
                  <li key={d.date} className="rounded-xl border border-line bg-card p-4">
                    <p className="text-xs font-medium text-ink-soft">{day(d.date)}</p>
                    <p className="font-semibold">{d.title}</p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {d.plans.map((plan) => (
                        <li key={`${plan.time}-${plan.title}`} className="flex gap-3">
                          <span className="w-11 shrink-0 tabular-nums text-ink-soft">
                            {plan.time}
                          </span>
                          {plan.title}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>

            <p className="caption">
              Plans can change on the day. This link works until{" "}
              {format(parseISO(trip.expiresAt), "d MMM yyyy")}.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
