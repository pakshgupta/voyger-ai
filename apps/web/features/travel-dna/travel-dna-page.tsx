"use client";

import { AppShell } from "@/components/app-shell";
import { DNATraits } from "./components/DNATraits";
import { PreferredDestinations } from "./components/PreferredDestinations";
import { TravelDNAHero } from "./components/TravelDNAHero";
import { TravelStyle } from "./components/TravelStyle";
import { travelDNAMock } from "./data/travel-data.mock";

export default function TravelDNAPage() {
  const dna = travelDNAMock;

  return (
    <AppShell>
      <main className="bg-[#FAF7F2]">
        <TravelDNAHero hero={dna.hero} />

        <DNATraits traits={dna.traits} />

        <TravelStyle styles={dna.style} />

        <PreferredDestinations destinations={dna.destinations} />
      </main>
    </AppShell>
  );
}
