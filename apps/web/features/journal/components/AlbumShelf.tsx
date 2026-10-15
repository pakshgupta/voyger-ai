"use client";

import { Camera, Clapperboard } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { PostcardArcs, postcardGradient } from "@/features/home/components/Postcard";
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
        className="group block rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative h-52 overflow-hidden rounded-3xl">
          {images.length ? (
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
          ) : (
            <div
              className={cn(
                "absolute inset-0 grid place-items-center bg-gradient-to-br text-white",
                postcardGradient(trip._id),
              )}
            >
              <PostcardArcs className="-right-6 -top-6 size-64" />
              <span className="relative inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1.5 text-sm font-semibold backdrop-blur">
                <Camera className="size-4" aria-hidden /> Add your photos
              </span>
            </div>
          )}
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

/** Each trip as an album: open it to add photos or replay the journey. */
export function AlbumShelf({
  trips,
  photos,
}: {
  trips: TripSummary[];
  photos: TripPhoto[];
}) {
  if (!trips.length) return null;

  return (
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {trips.map((trip, i) => (
        <Album
          key={trip._id}
          trip={trip}
          index={i}
          photos={photos.filter((p) => p.tripId === trip._id)}
        />
      ))}
    </ul>
  );
}
