"use client";

import { AppShell } from "@/components/app-shell";
import { AIReflectionCard } from "./components/AIReflectionCard";
import { ExpenseSummary } from "./components/ExpenseSummary";
import { FadeSection } from "./components/FadeSection";
import { FloatingActionBar } from "./components/FloatingActionBar";
import { JournalSection } from "./components/JournalSection";
import { JourneyRoute } from "./components/JourneyRoute";
import { JourneyTimeline } from "./components/JourneyTimeline";
import { MemoryBookHero } from "./components/MemoryBookHero";
import { MemoryBookNavigation } from "./components/MemoryBookNavigation";
import { MemoryGallery } from "./components/MemoryGallery";
import { MemorySection } from "./components/MemorySection";
import { PlacesVisited } from "./components/PlacesVisited";
import { RestaurantList } from "./components/RestaurantList";
import { ShareCard } from "./components/ShareCard";
import { TravelRecapCard } from "./components/TravelRecapCard";
import { TripOverview } from "./components/TripOverview";
import { memoryBookMock } from "./data/memory-book.mock";

export default function MemoryBookPage() {
  const trip = memoryBookMock;

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-10 lg:px-10">
        <MemoryBookHero trip={trip} />

        <MemoryBookNavigation />

        <MemorySection id="overview">
          <TripOverview trip={trip} />
        </MemorySection>

        <MemorySection id="reflection">
          <AIReflectionCard reflection={trip.aiReflection} />
        </MemorySection>

        <MemorySection id="timeline">
          <JourneyTimeline timeline={trip.timeline} />
        </MemorySection>

        <MemorySection id="gallery">
          <MemoryGallery images={trip.gallery} />
        </MemorySection>

        <MemorySection id="route">
          <JourneyRoute route={trip.route} />
        </MemorySection>

        <MemorySection id="places">
          <PlacesVisited places={trip.places} />
        </MemorySection>

        <MemorySection id="restaurants">
          <RestaurantList restaurants={trip.restaurants} />
        </MemorySection>

        <ExpenseSummary />

        <MemorySection id="journal">
          <JournalSection journal={trip.journal} />
        </MemorySection>

        <MemorySection id="journal">
          <JournalSection journal={trip.journal} />
        </MemorySection>

        <MemorySection id="share">
          <ShareCard />
        </MemorySection>

        <FadeSection>
          <TravelRecapCard />
        </FadeSection>

        <FloatingActionBar />
      </main>
    </AppShell>
  );
}
