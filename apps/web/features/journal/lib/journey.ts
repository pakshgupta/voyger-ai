import { venueFor, type Venue } from "@/features/planner/lib/picks";
import { flattenDays } from "@/features/trip/lib/itinerary";
import type { Itinerary } from "@/features/trip/types";
import { wallClock } from "@/lib/dates";

import type { TripNote, TripPhoto } from "../types";

/** One place on the trip, with what the traveler kept from it. */
export interface Stop {
  id: string;
  dayId: string;
  dayNumber: number;
  title: string;
  description: string | null;
  /** "HH:mm" at the destination. */
  time: string;
  skipped: boolean;
  venue?: Venue;
  /** Where it is, when Voyager knows. */
  position?: [number, number];
  photos: TripPhoto[];
  notes: TripNote[];
}

export interface JournalDay {
  id: string;
  dayNumber: number;
  /** yyyy-MM-dd */
  date: string;
  title: string;
  stops: Stop[];
}

export interface Journal {
  days: JournalDay[];
  /** Photos not linked to a place yet. */
  unsorted: TripPhoto[];
  /** Notes about the trip in general. */
  tripNotes: TripNote[];
  photoCount: number;
}

const byTaken = (a: TripPhoto, b: TripPhoto) =>
  (a.takenAt ?? a.createdAt).localeCompare(b.takenAt ?? b.createdAt);

export function buildJournal(
  itinerary: Itinerary,
  venues: Venue[],
  photos: TripPhoto[],
  notes: TripNote[],
): Journal {
  const days = flattenDays(itinerary);
  const known = new Set(days.flatMap((d) => d.activities.map((a) => a._id)));

  return {
    days: days.map((day) => ({
      id: day._id,
      dayNumber: day.dayNumber,
      date: day.date.slice(0, 10),
      title: day.title ?? `Day ${day.dayNumber}`,
      stops: [...day.activities]
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((activity) => {
          const venue = venueFor(
            { title: activity.title, description: activity.description ?? "" },
            venues,
          );

          return {
            id: activity._id,
            dayId: day._id,
            dayNumber: day.dayNumber,
            title: activity.title,
            description: activity.description,
            time: wallClock(activity.startTime),
            skipped:
              activity.status === "skipped" || activity.status === "cancelled",
            venue,
            position:
              typeof venue?.latitude === "number" &&
              typeof venue.longitude === "number"
                ? ([venue.latitude, venue.longitude] as [number, number])
                : undefined,
            photos: photos
              .filter((p) => p.activityId === activity._id)
              .sort(byTaken),
            notes: notes.filter((n) => n.activityId === activity._id),
          };
        }),
    })),
    unsorted: photos
      .filter((p) => !p.activityId || !known.has(p.activityId))
      .sort(byTaken),
    tripNotes: notes.filter((n) => !n.activityId || !known.has(n.activityId)),
    photoCount: photos.length,
  };
}

/** The day a photo was probably taken on, by its capture date. */
export function likelyDay(photo: TripPhoto, days: JournalDay[]) {
  const taken = (photo.takenAt ?? "").slice(0, 10);
  return days.find((d) => d.date === taken);
}

export type Scene =
  | { kind: "intro" }
  | { kind: "day"; day: JournalDay }
  | { kind: "stop"; stop: Stop; index: number }
  | { kind: "outro" };

/**
 * The replay as a sequence of scenes: a title, then each day's card and its
 * places in order. Skipped plans didn't happen, so they're left out; places
 * with neither a map position nor anything kept are too.
 */
export function journeyScenes(journal: Journal): Scene[] {
  const scenes: Scene[] = [{ kind: "intro" }];
  let index = 0;

  for (const day of journal.days) {
    const stops = day.stops.filter(
      (s) =>
        !s.skipped && (s.position || s.photos.length > 0 || s.notes.length > 0),
    );
    if (!stops.length) continue;

    scenes.push({ kind: "day", day });
    for (const stop of stops) scenes.push({ kind: "stop", stop, index: ++index });
  }

  scenes.push({ kind: "outro" });
  return scenes;
}

/** How long a scene stays on screen, in ms. More photos, a little longer. */
export function sceneDuration(scene: Scene): number {
  switch (scene.kind) {
    case "intro":
      return 3200;
    case "day":
      return 2600;
    case "stop":
      // Flight and route first (~3 s), then time with the photos.
      return Math.min(9000, 5200 + Math.max(0, scene.stop.photos.length - 1) * 1200);
    case "outro":
      return 0;
  }
}
