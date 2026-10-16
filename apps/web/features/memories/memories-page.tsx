"use client";

import { Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { SectionHeading } from "@/features/home/components/SectionHeading";
import { AlbumShelf } from "@/features/journal/components/AlbumShelf";
import { useDashboardTrips } from "@/queries/dashboard";
import { useAllPhotos } from "@/queries/media";
import { useMemories } from "@/queries/memory";
import { useReflections } from "@/queries/reflection";

import { AddMemoryDialog } from "./components/AddMemoryDialog";
import { MemoryList } from "./components/MemoryList";
import { ReflectionDialog } from "./components/ReflectionDialog";
import { ReflectionList } from "./components/ReflectionList";

export default function MemoriesPage() {
  const memories = useMemories();
  const reflections = useReflections();
  const trips = useDashboardTrips();
  const photos = useAllPhotos();
  // `?reflect=<tripId>` (from a "How was it?" reminder) opens the reflection.
  const reflectOn = useSearchParams().get("reflect");

  const [adding, setAdding] = useState(false);
  const [reflecting, setReflecting] = useState(false);
  // Bumped after a save so the list drops any filter that would hide the new memory.
  const [savedCount, setSavedCount] = useState(0);

  // Trips a traveler can reflect on: anything not cancelled, newest first,
  // with the one a reminder asked about at the top (it's preselected).
  const reflectable = useMemo(
    () =>
      (trips.data ?? [])
        .filter((t) => t.status !== "cancelled")
        .sort(
          (a, b) =>
            Number(b._id === reflectOn) - Number(a._id === reflectOn) ||
            +new Date(b.startDate) - +new Date(a.startDate),
        ),
    [trips.data, reflectOn],
  );

  const canOpenRequested = reflectable[0]?._id === reflectOn;

  useEffect(() => {
    if (reflectOn && canOpenRequested) setReflecting(true);
  }, [reflectOn, canOpenRequested]);

  const tripsById = useMemo(
    () => new Map((trips.data ?? []).map((t) => [t._id, t])),
    [trips.data],
  );
  const tripTitles = useMemo(
    () => new Map((trips.data ?? []).map((t) => [t._id, t.title])),
    [trips.data],
  );

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl space-y-14 px-6 py-8 md:py-12 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="eyebrow text-sunset-700">Memories</p>
            <h1 className="heading-display">Moments worth keeping</h1>
            <p className="lead">
              Everything you save here helps Voyager plan trips that feel like
              yours.{" "}
              <Link
                href={ROUTES.TRAVEL_DNA}
                className="whitespace-nowrap rounded-sm font-semibold text-ocean-700 underline underline-offset-4"
              >
                See your Travel DNA
              </Link>
            </p>
          </div>

          <Button size="lg" onClick={() => setAdding(true)}>
            <Plus /> Add a memory
          </Button>
        </header>

        {reflectable.length > 0 && (
          <section className="space-y-6">
            <SectionHeading badge="Trip journals" title="Your trips, in photos" />
            <AlbumShelf trips={reflectable} photos={photos.data ?? []} />
          </section>
        )}

        <section className="space-y-6">
          <SectionHeading badge="Moments" title="Things worth remembering" />
          <MemoryList
            key={savedCount}
            memories={memories.data}
            trips={tripsById}
            isLoading={memories.isLoading}
            isError={memories.isError}
            onRetry={() => void memories.refetch()}
            onAdd={() => setAdding(true)}
          />
        </section>

        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              badge="Reflections"
              title="Looking back on your trips"
            />

            {reflectable.length > 0 && (
              <Button variant="accent" onClick={() => setReflecting(true)}>
                <Sparkles /> Reflect on a trip
              </Button>
            )}
          </div>

          <ReflectionList
            reflections={reflections.data}
            tripTitles={tripTitles}
            isLoading={reflections.isLoading}
            isError={reflections.isError}
            onRetry={() => void reflections.refetch()}
            canReflect={reflectable.length > 0}
            onReflect={() => setReflecting(true)}
          />
        </section>
      </div>

      <AddMemoryDialog
        open={adding}
        onOpenChange={setAdding}
        onSaved={() => setSavedCount((n) => n + 1)}
        trips={reflectable}
      />

      {reflectable.length > 0 && (
        <ReflectionDialog
          open={reflecting}
          onOpenChange={setReflecting}
          trips={reflectable}
        />
      )}
    </AppShell>
  );
}
