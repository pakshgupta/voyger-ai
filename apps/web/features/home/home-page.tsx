"use client";

import { AppShell } from "@/components/app-shell";

import { useDashboard } from "@/queries/dashboard";
import { AIInsight } from "./components/AIInsightCard";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { DestinationGrid } from "./components/DestinationGrid";
import { Hero } from "./components/Hero";
import { MemoryGrid } from "./components/MemoryGrid";
import { QuickActions } from "./components/QuickActions";
import { StatsGrid } from "./components/StatsGrid";

export default function HomePage() {
  const { data: dashboard, isLoading, isError, error } = useDashboard();

  if (isLoading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  if (isError) {
    return (
      <AppShell>
        <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-6">
          <div className="rounded-3xl border bg-card p-10 text-center shadow-sm">
            <h2 className="text-2xl font-bold">
              Unable to load your dashboard
            </h2>

            <p className="mt-3 text-muted-foreground">
              {error instanceof Error
                ? error.message
                : "Something went wrong while loading Voyager."}
            </p>
          </div>
        </main>
      </AppShell>
    );
  }

  if (!dashboard) {
    return null;
  }

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-8 lg:px-10">
        <Hero user={dashboard.user} journey={dashboard.currentJourney} />

        <AIInsight insight={dashboard.aiInsight} />

        <StatsGrid stats={dashboard.stats} />

        <QuickActions actions={dashboard.quickActions} />

        <DestinationGrid destinations={dashboard.inspirations} />

        <MemoryGrid memories={dashboard.recentMemories} />
      </main>
    </AppShell>
  );
}
