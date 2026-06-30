"use client";

import { AppShell } from "@/components/app-shell";

import { AIIntroduction } from "./components/AIIntroduction";
import { DreamDestination } from "./components/DreamDestination";
import { PlannerHero } from "./components/PlannerHero";
import { plannerMock } from "./data/planner.mock";

export default function PlannerPage() {
  const planner = plannerMock;

  return (
    <AppShell>
      <main className="bg-[#FAF7F2]">
        <PlannerHero hero={planner.hero} />

        <DreamDestination destination={planner.destination} />

        <AIIntroduction ai={planner.ai} />
      </main>
    </AppShell>
  );
}
