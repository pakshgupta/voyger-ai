"use client";

import { Shuffle } from "lucide-react";

import { NativeSelect } from "@/components/ui/native-select";

import { likelyDay, type JournalDay } from "../lib/journey";
import type { TripPhoto } from "../types";
import { PlaceOptions } from "./PhotoViewer";
import { Polaroid } from "./Polaroid";

/**
 * Photos added without a place. Each one asks "where was this?", with the
 * day it was taken on suggested first, so sorting a batch takes a minute.
 */
export function UnsortedTray({
  photos,
  days,
  onAssign,
  onOpen,
}: {
  photos: TripPhoto[];
  days: JournalDay[];
  onAssign: (photo: TripPhoto, activityId: string) => void;
  onOpen: (photo: TripPhoto) => void;
}) {
  if (!photos.length) return null;

  return (
    <section
      aria-labelledby="unsorted-heading"
      className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Shuffle className="size-5 text-sunset-700" aria-hidden />
        <h2 id="unsorted-heading" className="heading-3">
          Where were these taken?
        </h2>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        Pick a place for each photo and it joins that stop on your journey.
      </p>

      <ul className="-mx-5 mt-4 flex gap-5 overflow-x-auto px-5 pb-3 pt-2 sm:-mx-6 sm:px-6">
        {photos.map((photo) => {
          const day = likelyDay(photo, days);
          const ordered = day ? [day, ...days.filter((d) => d.id !== day.id)] : days;

          return (
            <li key={photo._id} className="w-[168px] shrink-0 space-y-2">
              <Polaroid photo={photo} onOpen={onOpen} />
              <NativeSelect
                aria-label="Where was this taken?"
                value=""
                onChange={(e) => e.target.value && onAssign(photo, e.target.value)}
                className="text-sm"
              >
                <PlaceOptions days={ordered} />
              </NativeSelect>
              {day && (
                <p className="caption">Taken on day {day.dayNumber}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
