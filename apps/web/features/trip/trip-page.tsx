"use client";

import { AppShell } from "@/components/app-shell";
import { AICompanionCard } from "./components/AICompanionCard";
import { BottomActionBar } from "./components/BottomActionBar";
import { BudgetCard } from "./components/BudgetCard";
import { CurrentWeather } from "./components/CurrentWeather";
import { DailyReflection } from "./components/DailyReflection";
import { EmergencyCard } from "./components/EmergencyCard";
import { LiveRoute } from "./components/LiveRoute";
import { QuickActions } from "./components/QuickActions";
import { ReservationList } from "./components/ReservationList";
import { TodayTimeline } from "./components/TodayTimeline";
import { TravelTips } from "./components/TravelTips";
import { TripHero } from "./components/TripHero";
import { TripNavigation } from "./components/TripNavigation";
import { TripProgress } from "./components/TripProgress";
import { TripStats } from "./components/TripStats";
import { tripMock } from "./data/trip.mock";

export default function TripPage() {
  const trip = tripMock;

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-10 lg:px-10">
        <TripHero trip={trip} />

        <TripNavigation />

        <TripProgress currentDay={trip.currentDay} totalDays={trip.totalDays} />

        <TripStats trip={trip} />

        <AICompanionCard insight={trip.ai} />

        <TodayTimeline events={trip.timeline} />

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <div className="space-y-8">
            <CurrentWeather weather={trip.weather} />

            <BudgetCard budget={trip.budget} />

            <EmergencyCard emergency={trip.emergency} />
          </div>

          <ReservationList reservations={trip.reservations} />
        </div>

        <QuickActions actions={trip.actions} />

        <div className="grid gap-8 lg:grid-cols-[1.4fr_420px]">
          <LiveRoute events={trip.timeline} />

          <TravelTips tips={trip.tips} />
        </div>

        <DailyReflection reflection={trip.reflection} />

        <BottomActionBar />
      </main>
    </AppShell>
  );
}
