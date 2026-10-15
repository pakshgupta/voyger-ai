"use client";

import { format, parseISO } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
  RotateCcw,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateRange } from "@/features/home/lib/trips";
import { allVenues } from "@/features/planner/lib/picks";
import { cn } from "@/lib/utils";
import { useTripNotes, useTripPhotos } from "@/queries/media";
import { useItinerary } from "@/queries/trip";

import { JourneyMap, type Camera } from "./components/JourneyMap";
import { tilt } from "./components/Polaroid";
import {
  buildJournal,
  journeyScenes,
  sceneDuration,
  type Scene,
  type Stop,
} from "./lib/journey";
import { photoUrl } from "./lib/photos";

const placeName = (destination: string) => destination.split(",")[0]?.trim() || destination;

/** The stop's photos as a stack of prints, the top one changing over time. */
function PhotoStack({ stop, paused }: { stop: Stop; paused: boolean }) {
  const images = stop.photos.filter((p) => p.type === "image");
  const [top, setTop] = useState(0);

  useEffect(() => {
    if (paused || images.length < 2) return;
    const timer = window.setInterval(() => setTop((i) => (i + 1) % images.length), 1200);
    return () => window.clearInterval(timer);
  }, [images.length, paused]);

  // No photos of their own: Voyager's picture of the place, labelled as such.
  if (!images.length) {
    return stop.venue?.photoUrl ? (
      <figure className="relative w-56 rotate-[-2deg] rounded-md bg-card p-2 pb-3 shadow-lift sm:w-64">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stop.venue.photoUrl} alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
        <figcaption className="mt-1.5 text-xs text-ink-mute">Photo of the place, not yours</figcaption>
      </figure>
    ) : null;
  }

  const ordered = [...images.slice(top), ...images.slice(0, top)].slice(0, 4).reverse();

  return (
    <div className="relative h-60 w-56 sm:h-72 sm:w-64">
      <AnimatePresence initial={false}>
        {ordered.map((photo, i) => {
          const isTop = i === ordered.length - 1;
          return (
            <motion.figure
              key={photo._id}
              initial={{ opacity: 0, y: 40, rotate: tilt(photo._id, 8) }}
              animate={{
                opacity: 1,
                y: 0,
                rotate: isTop ? tilt(photo._id, 3) : tilt(photo._id, 8),
                scale: isTop ? 1 : 0.94,
              }}
              exit={{ opacity: 0, x: -120, rotate: -14 }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
              className="absolute inset-x-0 top-0 rounded-md bg-card p-2 pb-3 shadow-lift"
              style={{ zIndex: i }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(photo.secureUrl, { w: 640, h: 640 })}
                alt={photo.caption ?? ""}
                className="aspect-square w-full rounded-sm object-cover"
              />
              <figcaption className="mt-1.5 line-clamp-1 min-h-5 font-display text-sm italic text-ink-soft">
                {isTop ? (photo.caption ?? "") : ""}
              </figcaption>
            </motion.figure>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function StopCard({ stop, index, paused }: { stop: Stop; index: number; paused: boolean }) {
  return (
    <motion.div
      key={stop.id}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5, delay: 1.4 }}
      className="pointer-events-none absolute inset-x-4 bottom-24 flex flex-col items-start gap-5 sm:inset-x-auto sm:bottom-28 sm:left-10 sm:flex-row sm:items-end"
    >
      <PhotoStack stop={stop} paused={paused} />

      <div className="max-w-md rounded-3xl bg-card/95 p-5 text-foreground shadow-lift backdrop-blur">
        <p className="eyebrow text-sunset-700">
          Stop {index} · Day {stop.dayNumber} · {stop.time}
        </p>
        <h2 className="mt-1 font-display text-2xl font-medium leading-tight sm:text-3xl">
          {stop.title}
        </h2>
        {stop.notes[0] ? (
          <blockquote className="mt-3 flex gap-2 font-display text-lg italic leading-snug text-foreground">
            <Quote className="mt-1 size-4 shrink-0 text-gold-700" aria-hidden />
            <span className="line-clamp-4">{stop.notes[0].observation}</span>
          </blockquote>
        ) : (
          stop.description && (
            <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{stop.description}</p>
          )
        )}
      </div>
    </motion.div>
  );
}

/** A title card over a dimmed map: the film's chapter breaks. */
function TitleCard({ eyebrow, title, detail }: { eyebrow: string; title: string; detail?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/55 px-6 text-center text-white"
    >
      <div>
        <motion.p
          initial={{ opacity: 0, letterSpacing: "0.5em" }}
          animate={{ opacity: 1, letterSpacing: "0.2em" }}
          transition={{ duration: 1 }}
          className="text-sm font-semibold uppercase text-sunset-200"
        >
          {eyebrow}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-3 font-display text-5xl font-medium leading-tight sm:text-7xl"
        >
          {title}
        </motion.h1>
        {detail && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-4 text-lg text-white/85"
          >
            {detail}
          </motion.p>
        )}
      </div>
    </motion.div>
  );
}

export default function JourneyPage() {
  const tripId = useSearchParams().get("id");
  const router = useRouter();
  const itinerary = useItinerary(tripId);
  const photos = useTripPhotos(tripId);
  const notes = useTripNotes(tripId);
  const reducedMotion = Boolean(useReducedMotion());

  const venues = useMemo(() => allVenues(itinerary.data?.context?.options ?? null), [itinerary.data]);
  const journal = useMemo(
    () =>
      itinerary.data && photos.data && notes.data
        ? buildJournal(itinerary.data, venues, photos.data, notes.data)
        : null,
    [itinerary.data, venues, photos.data, notes.data],
  );
  const scenes = useMemo<Scene[]>(() => (journal ? journeyScenes(journal) : []), [journal]);
  const located = useMemo(
    () => scenes.flatMap((s) => (s.kind === "stop" && s.stop.position ? [s.stop] : [])),
    [scenes],
  );

  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const scene = scenes[at];
  const last = scenes.length - 1;

  const go = useCallback((to: number) => setAt(Math.max(0, Math.min(last, to))), [last]);

  // Advance on a timer while playing; stop at the end.
  useEffect(() => {
    if (!playing || !scene || at >= last) return;
    const timer = window.setTimeout(() => go(at + 1), sceneDuration(scene));
    return () => window.clearTimeout(timer);
  }, [at, playing, scene, last, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "ArrowRight") go(at + 1);
      else if (e.key === "ArrowLeft") go(at - 1);
      else if (e.key === "Escape") router.push(`/journal?id=${tripId}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, go, router, tripId]);

  // Located stops reached so far (including this one), for the trail.
  const reached = useMemo(() => {
    const seen = new Set<string>();
    for (const s of scenes.slice(0, at + 1)) {
      if (s.kind === "stop" && s.stop.position) seen.add(s.stop.id);
    }
    return scene?.kind === "outro" ? located.length : seen.size;
  }, [scenes, at, scene, located.length]);

  const camera = useMemo<Camera>(() => {
    if (scene?.kind === "stop" && scene.stop.position) return { kind: "stop", stop: scene.stop };
    if (scene?.kind === "day") return { kind: "area", stops: scene.day.stops };
    return { kind: "overview" };
  }, [scene]);

  const trip = itinerary.data?.trip;
  const destination = placeName(itinerary.data?.stays[0]?.title ?? trip?.title ?? "");
  const loading = itinerary.isLoading || photos.isLoading || notes.isLoading;

  return (
    <main className="fixed inset-0 overflow-hidden bg-ink text-white">
      {loading || !journal || !trip ? (
        <div className="grid h-full place-items-center">
          {itinerary.isError ? (
            <p>We couldn&apos;t load this journey.</p>
          ) : (
            <p className="animate-pulse font-display text-2xl text-white/80">Unfolding the map…</p>
          )}
        </div>
      ) : (
        <>
          <JourneyMap stops={located} reached={reached} camera={camera} reducedMotion={reducedMotion} />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-ink/30" />

          <AnimatePresence mode="wait">
            {scene?.kind === "intro" && (
              <TitleCard
                key="intro"
                eyebrow="A journey through"
                title={destination}
                detail={formatDateRange(trip.startDate, trip.endDate)}
              />
            )}
            {scene?.kind === "day" && (
              <TitleCard
                key={scene.day.id}
                eyebrow={`Day ${scene.day.dayNumber} · ${format(parseISO(scene.day.date), "EEEE d MMMM")}`}
                title={scene.day.title}
              />
            )}
            {scene?.kind === "stop" && (
              <StopCard key={scene.stop.id} stop={scene.stop} index={scene.index} paused={!playing} />
            )}
            {scene?.kind === "outro" && (
              <motion.div
                key="outro"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 grid place-items-center bg-ink/60 px-6 text-center"
              >
                <div className="pointer-events-auto">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sunset-200">
                    {trip.title}
                  </p>
                  <h1 className="mt-3 font-display text-5xl font-medium sm:text-6xl">
                    What a trip.
                  </h1>
                  <p className="mt-4 text-lg text-white/85">
                    {journal.days.length} days · {scenes.filter((s) => s.kind === "stop").length} places ·{" "}
                    {journal.photoCount} {journal.photoCount === 1 ? "photo" : "photos"}
                  </p>
                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Button variant="accent" size="lg" onClick={() => { go(0); setPlaying(true); }}>
                      <RotateCcw /> Play again
                    </Button>
                    <Button asChild variant="secondary" size="lg">
                      <Link href={`/journal?id=${trip._id}`}>Back to the journal</Link>
                    </Button>
                  </div>
                  {journal.photoCount === 0 && (
                    <p className="mt-6 text-sm text-white/70">
                      Add your photos to the journal and they&apos;ll appear at each stop.
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Controls */}
          <div className="absolute right-4 top-4 z-10">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="rounded-full bg-card/90 text-foreground"
            >
              <Link href={`/journal?id=${trip._id}`} aria-label="Close the journey">
                <X />
              </Link>
            </Button>
          </div>

          <div className="absolute inset-x-4 bottom-4 z-10 mx-auto flex max-w-3xl items-center gap-3 rounded-2xl bg-card/90 p-2 text-foreground shadow-lift backdrop-blur">
            <Button variant="ghost" size="icon-sm" onClick={() => go(at - 1)} aria-label="Previous">
              <ChevronLeft />
            </Button>
            <Button
              size="icon-sm"
              onClick={() => (at >= last ? (go(0), setPlaying(true)) : setPlaying((p) => !p))}
              aria-label={playing && at < last ? "Pause" : "Play"}
            >
              {playing && at < last ? <Pause /> : <Play />}
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={() => go(at + 1)} aria-label="Next">
              <ChevronRight />
            </Button>

            <ol className="flex flex-1 items-center gap-1" aria-label="Journey progress">
              {scenes.map((s, i) => (
                <li key={i} className={cn("flex-1", s.kind === "day" && "flex-[0.4]")}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-label={
                      s.kind === "stop"
                        ? `Stop ${s.index}: ${s.stop.title}`
                        : s.kind === "day"
                          ? `Day ${s.day.dayNumber}`
                          : s.kind === "intro"
                            ? "Start"
                            : "End"
                    }
                    aria-current={i === at ? "step" : undefined}
                    className={cn(
                      "block h-1.5 w-full rounded-full transition-colors",
                      i < at ? "bg-sunset-500" : i === at ? "bg-sunset-600" : "bg-line-strong",
                      s.kind === "day" && i >= at && "bg-ocean-200",
                    )}
                  />
                </li>
              ))}
            </ol>

            <span className="hidden pr-2 text-xs font-semibold tabular-nums text-ink-soft sm:block">
              Space to pause · ← →
            </span>
          </div>

          <p className="sr-only" aria-live="polite">
            {scene?.kind === "stop"
              ? `Stop ${scene.index}: ${scene.stop.title}`
              : scene?.kind === "day"
                ? `Day ${scene.day.dayNumber}: ${scene.day.title}`
                : ""}
          </p>
        </>
      )}
    </main>
  );
}
