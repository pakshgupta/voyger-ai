"use client";

import { AppShell } from "@/components/app-shell";
import { ConnectedServices } from "./components/ConnectedServices";
import { CountryPassport } from "./components/CountryPassport";
import { ExportMemories } from "./components/ExportMemories";
import { JourneyEnding } from "./components/JourneyEnding";
import { PassportHero } from "./components/PassportHero";
import { PassportStats } from "./components/PassportStats";
import { Preferences } from "./components/Preferences";
import { TravelBadges } from "./components/TravelBadges";
import { TravelTimeline } from "./components/TravelTimeline";
import { profileMock } from "./data/profile.mock";

export default function ProfilePage() {
  const profile = profileMock;

  return (
    <AppShell>
      <main className="bg-[#FAF7F2]">
        <PassportHero hero={profile.hero} />

        <PassportStats stats={profile.stats} />

        <TravelBadges achievements={profile.achievements} />

        <CountryPassport countries={profile.countries} />

        <TravelTimeline timeline={profile.timeline} />

        <ConnectedServices services={profile.services} />

        <Preferences preferences={profile.preferences} />

        <ExportMemories exports={profile.exports} />

        <JourneyEnding ending={profile.ending} />
      </main>
    </AppShell>
  );
}
