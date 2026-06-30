"use client";

import { AppShell } from "@/components/app-shell";
import { DNATraits } from "./components/DNATraits";
import { NextChapters } from "./components/NextChapters";
import { PreferredDestinations } from "./components/PreferredDestinations";
import { TasteProfile } from "./components/TasteProfile";
import { TravelDNAHero } from "./components/TravelDNAHero";
import { TravelRadar } from "./components/TravelRadar";
import { TravelRhythm } from "./components/TravelRhythm";
import { TravelStyle } from "./components/TravelStyle";
import { VoyagerObservations } from "./components/VoyagerObservations";
import { travelDNAMock } from "./data/travel-data.mock";

export default function TravelDNAPage() {
  const dna = travelDNAMock;

  return (
    <AppShell>
      <main className="bg-[#FAF7F2]">
        <TravelDNAHero hero={dna.hero} />

        <TravelRadar traits={dna.traits} />

        <DNATraits traits={dna.traits} />

        <TravelStyle styles={dna.style} />

        <PreferredDestinations destinations={dna.destinations} />

        <TasteProfile taste={dna.taste} />

        <TravelRhythm rhythm={dna.rhythm} />

        <VoyagerObservations observations={dna.observations} />

        <NextChapters chapters={dna.nextChapters} />
      </main>
    </AppShell>
  );
}
