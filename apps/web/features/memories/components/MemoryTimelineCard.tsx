import { Sparkles } from "lucide-react";
import Image from "next/image";

import type { MemoryEntry } from "../types";

interface MemoryTimelineCardProps {
  memory: MemoryEntry;
  reverse?: boolean;
}

export function MemoryTimelineCard({
  memory,
  reverse = false,
}: MemoryTimelineCardProps) {
  return (
    <li
      className={`grid grid-cols-1 gap-6 md:grid-cols-[1.3fr_1fr] md:items-center ${
        reverse
          ? "md:[&>*:first-child]:order-2 md:[&>*:last-child]:order-1"
          : ""
      }`}
    >
      {/* Image */}

      <div className="relative overflow-hidden rounded-[2rem] shadow-card">
        <Image
          src={memory.image}
          alt={memory.place}
          width={1280}
          height={960}
          loading="lazy"
          className="h-full max-h-[28rem] w-full object-cover transition-transform duration-500 hover:scale-105"
        />

        <div
          className={`absolute left-4 top-4 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${memory.color} text-ink`}
        >
          {memory.mood}
        </div>
      </div>

      {/* Content */}

      <div className={reverse ? "md:text-right" : ""}>
        <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
          {memory.date}
        </div>

        <h3 className="mt-1 font-display text-3xl font-bold leading-tight">
          {memory.place}
        </h3>

        <p
          className={`mt-4 max-w-md text-lg leading-relaxed text-ink-soft ${
            reverse ? "md:ml-auto" : ""
          }`}
        >
          <span className="font-script text-2xl text-foreground">
            "{memory.note}"
          </span>
        </p>

        <div
          className={`mt-5 inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-primary shadow-soft ${
            reverse ? "md:ml-auto" : ""
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />

          <span>Voyager: "This is one of your happiest days on record."</span>
        </div>
      </div>
    </li>
  );
}
