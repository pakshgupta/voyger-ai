"use client";

import { format, parseISO } from "date-fns";
import { ArrowLeft, Clapperboard, ImagePlus, Quote } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { allVenues } from "@/features/planner/lib/picks";
import { formatDateRange } from "@/features/home/lib/trips";
import { cn } from "@/lib/utils";
import {
  useAddNote,
  useDeleteNote,
  useDeletePhoto,
  useTripNotes,
  useTripPhotos,
  useUpdatePhoto,
  useUploadQueue,
} from "@/queries/media";
import { useItinerary } from "@/queries/trip";

import { PhotoViewer } from "./components/PhotoViewer";
import { StopEntry } from "./components/StopEntry";
import { UnsortedTray } from "./components/UnsortedTray";
import { buildJournal, journeyScenes } from "./lib/journey";
import { ACCEPT, isAccepted, photoUrl } from "./lib/photos";
import type { TripPhoto } from "./types";

/** The trip's photos as a mosaic: one large, the rest around it. */
function Mosaic({ urls }: { urls: string[] }) {
  if (!urls.length) {
    return <div className="absolute inset-0 bg-gradient-to-br from-ocean-700 via-ocean-800 to-sunset-700" />;
  }

  return (
    <div className="absolute inset-0 grid grid-cols-4 grid-rows-2 gap-1">
      {urls.slice(0, 5).map((url, i) => (
        <motion.div
          key={url}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.08, duration: 0.6 }}
          className={cn(
            "overflow-hidden bg-ocean-900",
            i === 0 && "col-span-2 row-span-2",
            urls.length === 1 && "col-span-4",
            urls.length === 2 && "col-span-2 row-span-2",
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="size-full object-cover" />
        </motion.div>
      ))}
    </div>
  );
}

export default function JournalPage() {
  const tripId = useSearchParams().get("id");
  const itinerary = useItinerary(tripId);
  const photos = useTripPhotos(tripId);
  const notes = useTripNotes(tripId);
  const uploads = useUploadQueue(tripId ?? "");
  const updatePhoto = useUpdatePhoto(tripId ?? "");
  const deletePhoto = useDeletePhoto(tripId ?? "");
  const addNote = useAddNote(tripId ?? "");
  const deleteNote = useDeleteNote();

  const [viewing, setViewing] = useState<TripPhoto | null>(null);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const venues = useMemo(
    () => allVenues(itinerary.data?.context?.options ?? null),
    [itinerary.data],
  );
  const journal = useMemo(
    () =>
      itinerary.data
        ? buildJournal(itinerary.data, venues, photos.data ?? [], notes.data ?? [])
        : null,
    [itinerary.data, venues, photos.data, notes.data],
  );
  const scenes = useMemo(() => (journal ? journeyScenes(journal) : []), [journal]);

  if (!tripId) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-6 py-12">
          <ErrorState title="Which trip?" description="Open a journal from Memories." />
        </div>
      </AppShell>
    );
  }

  const loading = itinerary.isLoading || photos.isLoading;
  const trip = itinerary.data?.trip;

  // Your own photos first for the cover; the places Voyager found otherwise.
  const cover = [
    ...(photos.data ?? [])
      .filter((p) => p.type === "image")
      .map((p) => photoUrl(p.secureUrl, { w: 1200, h: 900 })),
    ...venues.filter((v) => v.photoUrl && v.kind === "place").map((v) => v.photoUrl!),
  ];
  const stopCount = scenes.filter((s) => s.kind === "stop").length;
  let stopIndex = 0;

  const addUnsorted = (files: File[]) => {
    uploads.add(files, null);
    toast(`Uploading ${files.length} ${files.length === 1 ? "photo" : "photos"}`, {
      description: "Then say where each one was taken.",
    });
  };

  const failed = uploads.items.filter((i) => i.status === "failed").length;
  const unsortedUploads = uploads.items.filter((i) => !i.activityId);

  return (
    <AppShell>
      <div
        className="mx-auto w-full max-w-5xl space-y-10 px-6 py-8 md:py-12 lg:px-10"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const files = [...e.dataTransfer.files].filter(isAccepted);
          if (files.length) addUnsorted(files);
        }}
      >
        <Link
          href={ROUTES.MEMORIES}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ocean-700 hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden /> Memories
        </Link>

        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-80 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        ) : itinerary.isError || !journal || !trip ? (
          <ErrorState title="We couldn't open this journal" onRetry={() => void itinerary.refetch()} />
        ) : (
          <>
            <header className="relative isolate h-80 overflow-hidden rounded-2xl shadow-card sm:h-96">
              <Mosaic urls={cover} />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 text-white sm:p-8">
                <div className="max-w-xl">
                  <p className="eyebrow text-white/80">
                    {formatDateRange(trip.startDate, trip.endDate)}
                  </p>
                  <h1 className="mt-2 heading-1 text-white">
                    {trip.title}
                  </h1>
                  <p className="mt-2 text-white/85">
                    {journal.days.length} days · {stopCount} places ·{" "}
                    {journal.photoCount} {journal.photoCount === 1 ? "photo" : "photos"}
                  </p>
                </div>
                <Button asChild variant="accent" className="shadow-lift">
                  <Link href={`/journey?id=${trip._id}`}>
                    <Clapperboard /> Play your journey
                  </Link>
                </Button>
              </div>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-ink-soft">
                Add photos to the places you went: drop them on a place, or
                anywhere on this page and sort them after.
              </p>
              <Button variant="outline" onClick={() => picker.current?.click()}>
                <ImagePlus /> Add photos
              </Button>
              <input
                ref={picker}
                type="file"
                accept={ACCEPT}
                multiple
                hidden
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])].filter(isAccepted);
                  if (files.length) addUnsorted(files);
                  e.target.value = "";
                }}
              />
            </div>

            {unsortedUploads.length > 0 && (
              <p role="status" className="caption">
                Uploading {unsortedUploads.filter((i) => i.status !== "failed").length}…
              </p>
            )}
            {failed > 0 && (
              <p role="alert" className="text-sm text-brick-700">
                {failed} {failed === 1 ? "photo" : "photos"} didn&apos;t upload.{" "}
                <button className="font-semibold underline" onClick={uploads.dismissFailed}>
                  Dismiss
                </button>
              </p>
            )}

            <UnsortedTray
              photos={journal.unsorted}
              days={journal.days}
              onOpen={setViewing}
              onAssign={(photo, activityId) =>
                updatePhoto.mutate(
                  { id: photo._id, patch: { activityId } },
                  { onError: () => toast.error("That didn't save. Try again?") },
                )
              }
            />

            {journal.tripNotes.length > 0 && (
              <section className="space-y-3">
                {journal.tripNotes.map((n) => (
                  <figure key={n._id} className="flex gap-2 rounded-2xl bg-gold-100/50 px-5 py-4">
                    <Quote className="mt-1 size-4 shrink-0 text-gold-700" aria-hidden />
                    <blockquote className="font-display text-lg italic">{n.observation}</blockquote>
                  </figure>
                ))}
              </section>
            )}

            <ol className="space-y-12">
              {journal.days.map((day) => (
                <li key={day.id}>
                  <div className="sticky top-14 z-10 -mx-2 mb-4 flex items-baseline gap-3 rounded-2xl bg-paper/90 px-2 py-2 backdrop-blur md:top-16">
                    <span className="font-display text-3xl font-medium text-sunset-700">
                      {day.dayNumber}
                    </span>
                    <div>
                      <h2 className="heading-2 leading-tight">{day.title}</h2>
                      <p className="caption">{format(parseISO(day.date), "EEEE d MMMM")}</p>
                    </div>
                  </div>

                  <ol className="relative space-y-2 border-l-2 border-dashed border-line-strong pl-4 sm:ml-4 sm:pl-6">
                    {day.stops.map((stop) => {
                      if (!stop.skipped) stopIndex += 1;

                      return (
                        <StopEntry
                          key={stop.id}
                          stop={stop}
                          index={stop.skipped ? 0 : stopIndex}
                          uploads={uploads.items.filter((i) => i.activityId === stop.id)}
                          onAddPhotos={(files) => uploads.add(files, stop.id)}
                          onOpenPhoto={setViewing}
                          onAddNote={(text) =>
                            addNote.mutateAsync({ observation: text, activityId: stop.id })
                          }
                          onDeleteNote={(id) => deleteNote.mutate(id)}
                        />
                      );
                    })}
                  </ol>
                </li>
              ))}
            </ol>
          </>
        )}

        {dragging && (
          <div
            aria-hidden
            className="pointer-events-none fixed inset-4 z-50 grid place-items-center rounded-2xl border-4 border-dashed border-ocean-400 bg-ocean-50/80 backdrop-blur-sm"
          >
            <p className="font-display text-2xl text-ocean-800">
              Drop your photos to add them to this trip
            </p>
          </div>
        )}
      </div>

      {journal && (
        <PhotoViewer
          photo={viewing}
          days={journal.days}
          canDelete={(photo) =>
            photo.mine !== false || itinerary.data?.access !== "member"
          }
          onClose={() => setViewing(null)}
          onChange={(photo, patch) => {
            setViewing({ ...photo, ...patch });
            updatePhoto.mutate({ id: photo._id, patch });
          }}
          onDelete={(photo) =>
            deletePhoto.mutate(photo._id, {
              onSuccess: () => toast("Photo deleted"),
            })
          }
        />
      )}
    </AppShell>
  );
}
