"use client";

import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import friends from "@/assets/memory-friends.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";
import paris from "@/assets/memory-paris.jpg";
import { AppShell } from "@/components/app-shell";
import { BookOpen, Camera, Heart, MapPin, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const entries = [
  {
    date: "March 12, 2026",
    place: "Paris, France",
    img: paris,
    note: "The croissant we still talk about. Café de Flore, table by the window. We split it three ways and ordered a second.",
    mood: "comfort",
    color: "bg-gold/30",
  },
  {
    date: "January 28, 2026",
    place: "Cape Town, South Africa",
    img: friends,
    note: "Watched the sun fall into the Atlantic from Lion's Head. Nobody spoke for ten full minutes.",
    mood: "awe",
    color: "bg-primary/10",
  },
  {
    date: "November 4, 2025",
    place: "Kyoto, Japan",
    img: kyoto,
    note: "Cherry petals on every step up to Kiyomizu. Tea ceremony with a stranger who became a friend.",
    mood: "wonder",
    color: "bg-sunset/15",
  },
  {
    date: "August 17, 2025",
    place: "Reykjavík, Iceland",
    img: iceland,
    note: "The aurora came an hour after we'd given up and were driving back to the hotel. We pulled over and stayed until 2am.",
    mood: "rare",
    color: "bg-nature/10",
  },
  {
    date: "May 9, 2025",
    place: "Lisbon, Portugal",
    img: lisbon,
    note: "Tram 28 — twice in one afternoon, just for the joy of it. Pastel de nata count: seven.",
    mood: "joy",
    color: "bg-sunset/15",
  },
];

export default function MemoriesPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="font-script text-2xl text-ink-soft">
              Your traveling life, in moments
            </div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Memory timeline
            </h1>
          </div>
          <Link
            href="/memory-book"
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background shadow-lift"
          >
            <BookOpen className="h-4 w-4" /> Open memory book
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { k: "312", v: "moments saved", i: Camera },
            { k: "47", v: "cities", i: MapPin },
            { k: "26", v: "journal entries", i: BookOpen },
            { k: "9", v: "favorite memories", i: Heart },
          ].map(({ k, v, i: I }) => (
            <div key={v} className="rounded-2xl bg-paper p-4 shadow-soft">
              <I className="h-4 w-4 text-primary" />
              <div className="mt-2 font-display text-2xl font-extrabold">
                {k}
              </div>
              <div className="text-xs text-ink-soft">{v}</div>
            </div>
          ))}
        </div>

        <ol className="mt-12 space-y-12">
          {entries.map((e, i) => (
            <li
              key={i}
              className="grid grid-cols-1 gap-6 md:grid-cols-[1.3fr_1fr] md:items-center"
            >
              <div
                className={`relative overflow-hidden rounded-[2rem] shadow-card ${i % 2 === 1 ? "md:order-2" : ""}`}
              >
                <Image
                  src={e.img}
                  alt={e.place}
                  width={1280}
                  height={960}
                  loading="lazy"
                  className="h-full max-h-[28rem] w-full object-cover"
                />
                <div
                  className={`absolute left-4 top-4 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${e.color} text-ink`}
                >
                  {e.mood}
                </div>
              </div>
              <div className={i % 2 === 1 ? "md:order-1 md:text-right" : ""}>
                <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  {e.date}
                </div>
                <h3 className="mt-1 font-display text-3xl font-bold leading-tight">
                  {e.place}
                </h3>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft md:inline-block">
                  <span className="font-script text-2xl text-foreground">
                    "{e.note}"
                  </span>
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-primary shadow-soft">
                  <Sparkles className="h-3.5 w-3.5" />
                  Voyager: "this is one of your happiest days on record."
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </AppShell>
  );
}
