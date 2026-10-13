"use client";

import { BedDouble, Landmark, UtensilsCrossed } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import type { Venue } from "../lib/picks";

const FALLBACK = {
  hotel: {
    Icon: BedDouble,
    tint: "from-ocean-100 via-ocean-50 to-paper-deep text-ocean-700",
  },
  restaurant: {
    Icon: UtensilsCrossed,
    tint: "from-sunset-100 via-sunset-50 to-paper-deep text-sunset-700",
  },
  place: {
    Icon: Landmark,
    tint: "from-lagoon-100 via-lagoon-50 to-paper-deep text-lagoon-700",
  },
} as const;

/**
 * A venue's photo, or a calm tinted placeholder when there is none (or it
 * fails to load: provider photo links can expire).
 */
export function VenuePhoto({
  src,
  kind,
  className,
}: {
  src?: string;
  kind: Venue["kind"];
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const { Icon, tint } = FALLBACK[kind];

  if (!src || failed) {
    return (
      <div
        aria-hidden
        className={cn(
          "flex items-center justify-center bg-gradient-to-br",
          tint,
          className,
        )}
      >
        <Icon className="size-8 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
