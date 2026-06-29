"use client";

import lisbon from "@/assets/memory-lisbon.jpg";
import { AppShell } from "@/components/app-shell";
import {
  Camera,
  Clock,
  CloudSun,
  Hotel,
  MapPin,
  Plane,
  Sun,
  Utensils,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const days = [
  {
    n: 1,
    date: "Sat, May 4",
    title: "Arrive in Lisbon",
    weather: "24° sunny",
    items: [
      {
        i: Plane,
        time: "11:40",
        label: "Land LIS · TAP 458",
        muted: "Window seat 14A",
      },
      {
        i: Hotel,
        time: "13:15",
        label: "Check in · Casa do Patio",
        muted: "Alfama courtyard suite",
      },
      {
        i: Utensils,
        time: "20:00",
        label: "Dinner · Taberna da Rua das Flores",
        muted: "Reserved · 2 guests",
      },
    ],
  },
  {
    n: 2,
    date: "Sun, May 5",
    title: "Alfama & sunset over the Tagus",
    weather: "23° clear",
    items: [
      {
        i: Camera,
        time: "09:30",
        label: "Walk Alfama lanes",
        muted: "Tram 28 at golden hour",
      },
      {
        i: Utensils,
        time: "13:00",
        label: "Lunch · Cervejaria Ramiro",
        muted: "Tiger prawns",
      },
      {
        i: Sun,
        time: "19:40",
        label: "Sunset · Miradouro da Senhora do Monte",
        muted: "Bring a cardigan",
      },
    ],
  },
  {
    n: 3,
    date: "Mon, May 6",
    title: "Day train to Sintra",
    weather: "22° partly cloudy",
    items: [
      {
        i: MapPin,
        time: "08:50",
        label: "Train Rossio → Sintra",
        muted: "40 min · scenic right side",
      },
      {
        i: Camera,
        time: "10:30",
        label: "Pena Palace + Moorish Castle",
        muted: "Tickets in wallet",
      },
      {
        i: Utensils,
        time: "19:30",
        label: "Dinner · A Travessa",
        muted: "Garden table",
      },
    ],
  },
];

export default function Itinerary() {
  return (
    <AppShell>
      {/* Hero */}
      <div className="relative">
        <div className="relative h-[42vh] overflow-hidden md:h-[52vh]">
          <Image
            src={lisbon}
            alt="Lisbon"
            width={1280}
            height={960}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/30 to-transparent" />
        </div>
        <div className="mx-auto -mt-32 max-w-7xl px-6">
          <div className="rounded-[2rem] bg-paper p-8 shadow-lift">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <div className="font-script text-2xl text-ink-soft">
                  Your itinerary
                </div>
                <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
                  Lisbon · Sintra · Algarve
                </h1>
                <div className="mt-2 text-ink-soft">
                  May 4 — May 15 · 12 days · 2 travelers
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/trip"
                  className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background shadow-soft"
                >
                  Start trip mode
                </Link>
                <button className="rounded-full bg-paper-deep px-5 py-2.5 text-sm font-semibold text-ink-soft">
                  Share with companion
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { i: CloudSun, k: "23° avg", v: "12 sunny days" },
                { i: Wallet, k: "€2,140", v: "of €2,800 budget" },
                { i: MapPin, k: "14", v: "places saved" },
                { i: Utensils, k: "9", v: "reservations" },
              ].map(({ i: I, k, v }) => (
                <div key={k} className="rounded-2xl bg-paper-deep p-4">
                  <I className="h-4 w-4 text-primary" />
                  <div className="mt-2 font-display text-2xl font-extrabold">
                    {k}
                  </div>
                  <div className="text-xs text-ink-soft">{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 grid max-w-7xl grid-cols-1 gap-10 px-6 pb-16 lg:grid-cols-[1.4fr_1fr]">
        {/* Timeline */}
        <div>
          <h2 className="font-display text-2xl font-bold">Day by day</h2>
          <ol className="relative mt-6 space-y-8 border-l border-dashed border-border pl-8">
            {days.map((d) => (
              <li key={d.n} className="relative">
                <span className="absolute -left-[42px] top-0 grid h-10 w-10 place-items-center rounded-full bg-gradient-ocean font-display text-sm font-bold text-primary-foreground shadow-soft">
                  {d.n}
                </span>
                <div className="rounded-3xl bg-paper p-6 shadow-soft">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                        {d.date}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-bold">
                        {d.title}
                      </h3>
                    </div>
                    <div className="rounded-full bg-gold/20 px-2.5 py-1 text-xs font-semibold text-gold-foreground">
                      {d.weather}
                    </div>
                  </div>
                  <ul className="mt-5 space-y-3">
                    {d.items.map((it, i) => {
                      const I = it.i;
                      return (
                        <li
                          key={i}
                          className="flex items-start gap-3 rounded-2xl bg-paper-deep p-3"
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-primary">
                            <I className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold">
                              {it.label}
                            </div>
                            <div className="text-xs text-ink-soft">
                              {it.muted}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink-soft">
                            <Clock className="h-3 w-3" />
                            {it.time}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Map + budget */}
        <aside className="space-y-6">
          <div className="overflow-hidden rounded-3xl bg-paper p-3 shadow-card">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-paper-deep to-paper">
              {/* faux map */}
              <svg viewBox="0 0 400 400" className="h-full w-full">
                <defs>
                  <pattern
                    id="grid"
                    width="20"
                    height="20"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 20 0 L 0 0 0 20"
                      fill="none"
                      stroke="oklch(0.85 0.02 75)"
                      strokeWidth="0.5"
                    />
                  </pattern>
                </defs>
                <rect width="400" height="400" fill="url(#grid)" />
                <path
                  d="M40,260 C120,180 200,300 360,140"
                  fill="none"
                  stroke="oklch(0.55 0.2 258)"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                />
                {[
                  { x: 40, y: 260, l: "LIS" },
                  { x: 160, y: 220, l: "Alfama" },
                  { x: 240, y: 200, l: "Sintra" },
                  { x: 360, y: 140, l: "Cascais" },
                ].map((p) => (
                  <g key={p.l}>
                    <circle cx={p.x} cy={p.y} r="8" fill="oklch(0.7 0.19 45)" />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="14"
                      fill="oklch(0.7 0.19 45 / 0.2)"
                    />
                    <text
                      x={p.x + 14}
                      y={p.y + 4}
                      fontFamily="Plus Jakarta Sans"
                      fontSize="11"
                      fontWeight="700"
                      fill="oklch(0.22 0.03 255)"
                    >
                      {p.l}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <div className="px-2 py-3 font-script text-lg text-ink-soft">
              "a coastline of small joys."
            </div>
          </div>

          <div className="rounded-3xl bg-paper p-6 shadow-soft">
            <h3 className="font-display text-lg font-bold">Budget</h3>
            <div className="mt-4 space-y-3 text-sm">
              {[
                { k: "Stays", v: 920, pct: 33, c: "bg-primary" },
                { k: "Food & drink", v: 540, pct: 19, c: "bg-sunset" },
                { k: "Transport", v: 380, pct: 14, c: "bg-nature" },
                { k: "Experiences", v: 300, pct: 11, c: "bg-gold" },
              ].map((r) => (
                <div key={r.k}>
                  <div className="flex justify-between">
                    <span className="text-ink-soft">{r.k}</span>
                    <span className="font-semibold">€{r.v}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-paper-deep">
                    <div
                      className={`h-full rounded-full ${r.c}`}
                      style={{ width: `${r.pct * 2}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between border-t border-border pt-4 font-display text-base font-bold">
              <span>Total planned</span>
              <span>
                €2,140{" "}
                <span className="text-xs font-medium text-ink-soft">
                  / €2,800
                </span>
              </span>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
