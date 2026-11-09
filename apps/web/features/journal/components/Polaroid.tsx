"use client";

import { motion } from "motion/react";

import { cn } from "@/lib/utils";

import { photoUrl } from "../lib/photos";
import type { TripPhoto } from "../types";

/** A small, stable tilt per photo, so a set looks laid by hand. */
export function tilt(id: string, range = 3): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(hash) % (range * 20 + 1)) / 10) - range;
}

/** A photo as a print: white border, a slight tilt, its caption below. */
export function Polaroid({
  photo,
  size = 168,
  onOpen,
  className,
}: {
  photo: TripPhoto;
  size?: number;
  onOpen?: (photo: TripPhoto) => void;
  className?: string;
}) {
  const rotate = tilt(photo._id);

  return (
    <motion.button
      type="button"
      onClick={() => onOpen?.(photo)}
      initial={{ opacity: 0, y: 10, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate }}
      whileHover={{ rotate: 0, y: -4, scale: 1.03 }}
      whileFocus={{ rotate: 0, y: -4, scale: 1.03 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      aria-label={photo.caption ? `Photo: ${photo.caption}` : "Open photo"}
      className={cn(
        "shrink-0 rounded-md bg-card p-1.5 pb-2 text-left shadow-lift outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      style={{ width: size }}
    >
      {photo.type === "video" ? (
        <video
          src={photo.secureUrl}
          muted
          playsInline
          preload="metadata"
          className="aspect-square w-full rounded-sm object-cover"
        />
      ) : (
        // Cloudinary resizes; next/image's optimizer isn't needed here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl(photo.secureUrl, { w: size * 2, h: size * 2 })}
          alt={photo.caption ?? ""}
          loading="lazy"
          className="aspect-square w-full rounded-sm bg-paper-deep object-cover"
        />
      )}
      <p className="mt-1.5 line-clamp-1 min-h-[1.25rem] px-0.5 font-display text-sm italic text-ink-soft">
        {photo.caption ?? (photo.mine === false && photo.addedBy ? `from ${photo.addedBy}` : "")}
      </p>
    </motion.button>
  );
}
