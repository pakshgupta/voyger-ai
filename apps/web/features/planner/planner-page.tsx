"use client";

import { AppShell } from "@/components/app-shell";

import { AIIntroduction } from "./components/AIIntroduction";
import { BudgetStory } from "./components/BudgetStory";
import { DreamDestination } from "./components/DreamDestination";
import { Experiences } from "./components/Experiences";
import { FlightTicket } from "./components/FlightTicket";
import { InspirationBoard } from "./components/InspirationBoard";
import { JourneyBuilder } from "./components/JourneyBuilder";
import { PackingGuide } from "./components/PackingGuide";
import { PlannerEnding } from "./components/PlannerEnding";
import { PlannerHero } from "./components/PlannerHero";
import { StayHero } from "./components/StayHero";
import { TravelDNASection } from "./components/TravelDNASection";
import { plannerMock } from "./data/planner.mock";

export default function PlannerPage() {
  const planner = plannerMock;

  return (
    <AppShell>
      <main className="bg-[#FAF7F2]">
        <PlannerHero hero={planner.hero} />

        <DreamDestination destination={planner.destination} />

        <AIIntroduction ai={planner.ai} />

        <InspirationBoard images={planner.inspiration} />

        <TravelDNASection insights={planner.travelDNA} />

        <BudgetStory budget={planner.budget} />

        <JourneyBuilder journey={planner.journey} />

        <Experiences experiences={planner.experiences} />

        <StayHero stay={planner.stay} />

        <FlightTicket flight={planner.flight} />

        <PackingGuide packing={planner.packing} />

        <PlannerEnding ending={planner.ending} />
      </main>
    </AppShell>
  );
}
