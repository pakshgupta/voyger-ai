import { AppShell } from "@/components/app-shell";
import { AIInsight } from "./components/AIInsightCard";
import { DestinationGrid } from "./components/DestinationGrid";
import { Hero } from "./components/Hero";
import { MemoryGrid } from "./components/MemoryGrid";
import { QuickActions } from "./components/QuickActions";
import { StatsGrid } from "./components/StatsGrid";
import { dashboardMock } from "./data/dashboard.mock";

export default function HomePage() {
  const dashboard = dashboardMock;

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
