"use client";

import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";

import { useDiscover } from "@/queries/discover";

import { DiscoverSkeleton } from "./components/DiscoverSkeleton";
import { HeroRecommendation } from "./components/HeroRecommendation";
import { RecommendationGrid } from "./components/RecommendationGrid";

export default function DiscoverPage() {
  const { data: discover, isLoading, isError, error, refetch } = useDiscover();

  if (isLoading) {
    return (
      <AppShell>
        <DiscoverSkeleton />
      </AppShell>
    );
  }

  if (isError) {
    return (
      <AppShell>
        <ErrorState
          title="Unable to load recommendations"
          description={
            error instanceof Error ? error.message : "Something went wrong."
          }
          onRetry={refetch}
        />
      </AppShell>
    );
  }

  if (!discover) {
    return (
      <AppShell>
        <EmptyState
          title="No recommendations available"
          description="Voyager is preparing personalized destinations for you."
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-6 py-10 lg:px-10">
        <HeroRecommendation recommendation={discover.heroRecommendation} />

        <RecommendationGrid recommendations={discover.recommendations} />
      </main>
    </AppShell>
  );
}
