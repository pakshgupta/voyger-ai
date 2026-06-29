"use client";

import { AppShell } from "@/components/app-shell";

import { discoverMock } from "./data/discover.mock";

import { HeroRecommendation } from "./components/HeroRecommendation";
import { RecommendationGrid } from "./components/RecommendationGrid";

export default function DiscoverPage() {
  const discover = discoverMock;

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-6 py-10 lg:px-10">
        <HeroRecommendation recommendation={discover.heroRecommendation} />

        <RecommendationGrid recommendations={discover.recommendations} />
      </main>
    </AppShell>
  );
}
