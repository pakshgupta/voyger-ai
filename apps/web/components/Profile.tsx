"use client";
import friends from "@/assets/memory-friends.jpg";
import { AppShell } from "@/components/app-shell";
import { Award, Bookmark, Heart, MapPin, Plane, Settings } from "lucide-react";
import Image from "next/image";

const badges = [
  { name: "First flight", year: "2019", color: "bg-primary/10 text-primary" },
  { name: "Sunset chaser", year: "x47", color: "bg-sunset/15 text-sunset-700" },
  { name: "Slow traveler", year: "Lvl 4", color: "bg-nature/10 text-nature" },
  { name: "Coastal soul", year: "★", color: "bg-gold/30 text-gold-foreground" },
  { name: "Aurora witness", year: "2025", color: "bg-primary/10 text-primary" },
  { name: "100 cafés", year: "127", color: "bg-sunset/15 text-sunset-700" },
];

export default function Profile() {
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Header */}
        <div className="relative overflow-hidden rounded-[2rem] shadow-lift">
          <Image
            src={friends}
            alt="Profile cover"
            width={1280}
            height={960}
            className="h-56 w-full object-cover sm:h-72"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-paper to-transparent" />
        </div>

        <div className="relative -mt-20 px-2 sm:px-8">
          <div className="flex flex-wrap items-end gap-6">
            <div className="grid h-28 w-28 place-items-center rounded-3xl bg-gradient-sunset font-display text-4xl font-extrabold text-white shadow-lift">
              M
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-script text-xl text-ink-soft">
                Traveler since 2019
              </div>
              <h1 className="font-display text-4xl font-extrabold tracking-tight">
                Maya Okafor
              </h1>
              <div className="mt-1 text-ink-soft">
                "Slow mornings, long coastlines, second pastries."
              </div>
            </div>
            <button className="inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2 text-sm font-semibold text-ink-soft shadow-soft">
              <Settings className="h-4 w-4" /> Preferences
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { k: "14", v: "countries", i: MapPin },
            { k: "47", v: "cities", i: MapPin },
            { k: "312", v: "memories", i: Heart },
            { k: "9.2k", v: "km flown", i: Plane },
          ].map(({ k, v, i: I }) => (
            <div key={v} className="rounded-2xl bg-paper p-5 shadow-soft">
              <I className="h-4 w-4 text-primary" />
              <div className="mt-3 font-display text-3xl font-extrabold">
                {k}
              </div>
              <div className="text-xs text-ink-soft">{v}</div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr]">
          {/* Passport badges */}
          <div className="rounded-3xl bg-paper p-6 shadow-card sm:p-8">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-gold-foreground" />
              <h2 className="font-display text-2xl font-bold">
                Passport badges
              </h2>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {badges.map((b) => (
                <div
                  key={b.name}
                  className="group relative overflow-hidden rounded-2xl bg-paper-deep p-5 shadow-soft"
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold ${b.color}`}
                  >
                    ✦
                  </div>
                  <div className="mt-4 font-display text-base font-bold">
                    {b.name}
                  </div>
                  <div className="text-xs text-ink-soft">{b.year}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Saved + preferences */}
          <div className="space-y-5">
            <div className="rounded-3xl bg-paper p-6 shadow-soft">
              <div className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-primary" />
                <h3 className="font-display text-lg font-bold">Saved places</h3>
              </div>
              <ul className="mt-4 space-y-3 text-sm">
                {[
                  "Casa do Patio — Lisbon",
                  "Café de Flore — Paris",
                  "Lion's Head — Cape Town",
                  "Manteigaria — Lisbon",
                  "Pena Palace — Sintra",
                ].map((p) => (
                  <li
                    key={p}
                    className="flex items-center justify-between rounded-2xl bg-paper-deep px-4 py-3"
                  >
                    <span>{p}</span>
                    <Heart className="h-4 w-4 text-sunset-700" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-gradient-dawn p-6 shadow-soft">
              <h3 className="font-display text-lg font-bold">
                Travel preferences
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  "Slow pace",
                  "Coastal",
                  "Food-first",
                  "Local stays",
                  "Trains over planes",
                  "Quiet neighborhoods",
                ].map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-ink shadow-soft"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
