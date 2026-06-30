"use client";

import { AppShell } from "@/components/app-shell";
import { AICompanionCard } from "./components/AICompanionCard";
import { BudgetCard } from "./components/BudgetCard";
import { CurrentWeather } from "./components/CurrentWeather";
import { ReservationList } from "./components/ReservationList";
import { TripHero } from "./components/TripHero";
import { TripStats } from "./components/TripStats";
import { tripMock } from "./data/trip.mock";

export default function TripPage() {
  const trip = tripMock;

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-10 lg:px-10">
        <TripHero trip={trip} />

        <TripStats trip={trip} />

        <AICompanionCard insight={trip.ai} />

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <div className="space-y-8">
            <CurrentWeather weather={trip.weather} />

            <BudgetCard budget={trip.budget} />
          </div>

          <ReservationList reservations={trip.reservations} />
        </div>
      </main>
    </AppShell>
  );
}
