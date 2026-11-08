"use client";

import { Camera, Clapperboard } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { postcardGradient } from "@/features/home/components/Postcard";
import { formatDateRange } from "@/features/home/lib/trips";
import type { TripSummary } from "@/features/home/types";
import { cn } from "@/lib/utils";

import { photoUrl } from "../lib/photos";
import type { TripPhoto } from "../types";
import { tilt } from "./Polaroid";

function Album({ trip, photos, index }: { trip: TripSummary; photos: TripPhoto[]; index: number }) {
  const images = photos.filter((p) => p.type === "image").slice(0, 3);

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <Link
        href={`/journal?id=${trip._id}`}
        className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative h-52 overflow-hidden rounded-2xl">
          <div className="absolute inset-0 bg-paper-deep">
            {images.map((photo, i) => (
              <div
                key={photo._id}
                className="absolute top-5 w-36 rounded-md bg-card p-1.5 pb-4 shadow-lift transition-transform duration-500 group-hover:-translate-y-1"
                style={{
                  left: `${6 + i * 22}%`,
                  transform: `rotate(${tilt(photo._id, 7)}deg)`,
                  zIndex: i,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl(photo.secureUrl, { w: 300, h: 300 })}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full rounded-sm object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-start justify-between gap-3 px-1">
          <div className="min-w-0">
            <h3 className="heading-3 truncate group-hover:text-ocean-800">{trip.title}</h3>
            <p className="caption">
              {formatDateRange(trip.startDate, trip.endDate)} ·{" "}
              {photos.length} {photos.length === 1 ? "photo" : "photos"}
            </p>
          </div>
          <Clapperboard
            className="mt-1 size-5 shrink-0 text-sunset-700 opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden
          />
        </div>
      </Link>
    </motion.li>
  );
}

/** A trip with no photos yet: a quiet row, not a big empty tile. */
function EmptyAlbum({ trip }: { trip: TripSummary }) {
  return (
    <li className="min-w-0">
      <Link
        href={`/journal?id=${trip._id}`}
        className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-card p-3 outline-none transition-colors hover:bg-paper focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white",
            postcardGradient(trip._id),
          )}
        >
          <Camera className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold group-hover:text-ocean-800">
            {trip.title}
          </span>
          <span className="caption">
            {formatDateRange(trip.startDate, trip.endDate)}
          </span>
        </span>
        <span className="shrink-0 text-xs font-semibold text-ocean-700">
          Add photos
        </span>
      </Link>
    </li>
  );
}

/**
 * Each trip as an album: open it to add photos or replay the journey. Trips
 * with photos get a shelf of polaroids; the rest are listed compactly.
 */
export function AlbumShelf({
  trips,
  photos,
}: {
  trips: TripSummary[];
  photos: TripPhoto[];
}) {
  if (!trips.length) return null;

  const photosOf = (trip: TripSummary) =>
    photos.filter((p) => p.tripId === trip._id);
  const withPhotos = trips.filter((t) => photosOf(t).length > 0);
  const without = trips.filter((t) => photosOf(t).length === 0);

  return (
    <div className="space-y-6">
      {withPhotos.length > 0 && (
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {withPhotos.map((trip, i) => (
            <Album key={trip._id} trip={trip} index={i} photos={photosOf(trip)} />
          ))}
        </ul>
      )}

      {without.length > 0 && (
        <div className="space-y-2">
          {withPhotos.length > 0 && (
            <p className="text-sm font-semibold text-ink-soft">No photos yet</p>
          )}
          <ul className="grid gap-2 md:grid-cols-2">
            {without.map((trip) => (
              <EmptyAlbum key={trip._id} trip={trip} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
