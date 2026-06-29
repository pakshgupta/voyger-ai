"use client";

import { AppShell } from "@/components/app-shell";

import { useMemoryStore } from "@/store/memory/memory.store";
import { Suspense } from "react";
import { CollectionsView } from "./components/CollectionsView";
import { GalleryInfinite } from "./components/GalleryInfinite";
import { MapView } from "./components/MapView";
import { MemoryHero } from "./components/MemoryHero";
import { MemorySkeleton } from "./components/MemorySkeleton";
import { MemoryToolbar } from "./components/MemoryToolbar";
import { TimelineInfinite } from "./components/TimelineInfinite";
import { memoryMock } from "./data/memory.mock";

export default function MemoryPage() {
  // const { data } = useMemoryOverview();

  const memory = memoryMock;

  const view = useMemoryStore((state) => state.view);

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-10 lg:px-10">
        <MemoryHero stats={memory.stats} />

        <MemoryToolbar />

        {view === "timeline" && (
          <Suspense fallback={<MemorySkeleton />}>
            <TimelineInfinite />
          </Suspense>
        )}
        {view === "gallery" && <GalleryInfinite />}

        {view === "map" && <MapView />}

        {view === "collections" && <CollectionsView />}
      </main>
    </AppShell>
  );
}
