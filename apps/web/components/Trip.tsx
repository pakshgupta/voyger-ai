"use client";
import lisbon from "@/assets/memory-lisbon.jpg";
import { AppShell } from "@/components/app-shell";
import {
  Bell,
  Camera,
  Cloud,
  Coffee,
  MapPin,
  Navigation,
  Sparkles,
  Sun,
  Utensils,
} from "lucide-react";
import Image from "next/image";

export default function Trip() {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Today hero */}
        <div className="relative overflow-hidden rounded-[2rem] shadow-lift">
          <Image
            src={lisbon}
            alt="Lisbon today"
            width={1280}
            height={960}
            className="h-72 w-full object-cover sm:h-96"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-black/60 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white">
            <div className="font-script text-2xl opacity-85">
              Day 3 · Lisbon
            </div>
            <h1 className="font-display text-4xl font-extrabold sm:text-5xl">
              A slow morning in Alfama.
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                <Sun className="h-3.5 w-3.5" /> 23° · clear
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                <MapPin className="h-3.5 w-3.5" /> Casa do Patio, Alfama
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr]">
          {/* Schedule */}
          <div>
            <h2 className="font-display text-2xl font-bold">Today's rhythm</h2>
            <div className="mt-5 space-y-3">
              {[
                {
                  t: "09:00",
                  i: Coffee,
                  title: "Pastéis at Manteigaria",
                  note: "Two blocks from your guesthouse",
                  state: "done",
                },
                {
                  t: "10:30",
                  i: Camera,
                  title: "Walk through Alfama lanes",
                  note: "Tram 28 passes every 12 min",
                  state: "now",
                },
                {
                  t: "13:00",
                  i: Utensils,
                  title: "Lunch · Cervejaria Ramiro",
                  note: "Voyager moved this 30 min later — kitchen runs slow today",
                  state: "next",
                },
                {
                  t: "16:30",
                  i: MapPin,
                  title: "Miradouro da Senhora do Monte",
                  note: "Sunset at 19:42 — leave by 19:00",
                  state: "later",
                },
                {
                  t: "20:30",
                  i: Utensils,
                  title: "Fado night · Tasca do Chico",
                  note: "Reservation confirmed",
                  state: "later",
                },
              ].map((it) => {
                const I = it.i;
                const tone =
                  it.state === "now"
                    ? "border-primary bg-primary/5"
                    : it.state === "done"
                      ? "opacity-60"
                      : "bg-paper";
                return (
                  <div
                    key={it.t}
                    className={`flex items-start gap-4 rounded-2xl border border-border p-4 shadow-soft ${tone}`}
                  >
                    <div className="w-14 shrink-0 text-right">
                      <div className="font-display text-base font-bold">
                        {it.t}
                      </div>
                      {it.state === "now" && (
                        <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                          Now
                        </div>
                      )}
                    </div>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper-deep text-primary">
                      <I className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-base font-semibold">
                        {it.title}
                      </div>
                      <div className="text-xs text-ink-soft">{it.note}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Companion sidebar */}
          <aside className="space-y-5">
            {/* AI assistant */}
            <div className="rounded-3xl bg-gradient-dawn p-6 shadow-card">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Voyager · just now
              </div>
              <p className="mt-3 font-display text-lg leading-snug">
                "There's a small jazz set at LX Factory tonight at 22:00. Want
                me to add it after dinner?"
              </p>
              <div className="mt-4 flex gap-2">
                <button className="rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background">
                  Add it
                </button>
                <button className="rounded-full bg-paper px-4 py-2 text-xs font-semibold text-ink-soft">
                  Maybe later
                </button>
              </div>
              <div className="mt-5 flex items-center gap-2 rounded-2xl bg-paper p-2">
                <input
                  className="flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-ink-soft/50"
                  placeholder="Ask Voyager anything…"
                />
                <button className="rounded-full bg-foreground px-3 py-2 text-xs font-semibold text-background">
                  Ask
                </button>
              </div>
            </div>

            {/* Route */}
            <div className="rounded-3xl bg-paper p-6 shadow-soft">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Navigation className="h-4 w-4 text-primary" />
                Optimized route
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <RouteStep from="Alfama" to="Ramiro" mins="14" mode="walk" />
                <RouteStep
                  from="Ramiro"
                  to="Miradouro"
                  mins="22"
                  mode="tram 28"
                />
                <RouteStep
                  from="Miradouro"
                  to="Tasca do Chico"
                  mins="9"
                  mode="walk"
                />
              </div>
            </div>

            {/* Notifications */}
            <div className="rounded-3xl bg-paper p-6 shadow-soft">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Bell className="h-4 w-4 text-sunset-700" />
                Gentle reminders
              </div>
              <ul className="mt-4 space-y-3 text-sm text-ink-soft">
                <li className="flex gap-2">
                  <Cloud className="mt-0.5 h-4 w-4 text-primary" /> Light breeze
                  after 19:00 — bring a layer.
                </li>
                <li className="flex gap-2">
                  <Coffee className="mt-0.5 h-4 w-4 text-sunset-700" /> Manteigaria
                  closes early on Sundays.
                </li>
                <li className="flex gap-2">
                  <Camera className="mt-0.5 h-4 w-4 text-gold" /> Golden hour
                  today: 19:14–19:42.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

function RouteStep({
  from,
  to,
  mins,
  mode,
}: {
  from: string;
  to: string;
  mins: string;
  mode: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-paper-deep p-3">
      <div className="flex-1">
        <div className="font-semibold">
          {from} → {to}
        </div>
        <div className="text-xs text-ink-soft">{mode}</div>
      </div>
      <div className="rounded-full bg-paper px-3 py-1 text-xs font-bold">
        {mins} min
      </div>
    </div>
  );
}
