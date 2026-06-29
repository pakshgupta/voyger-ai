"use client";

import { AppShell } from "@/components/app-shell";
import {
  Backpack,
  CalendarHeart,
  Check,
  CloudSun,
  Hotel,
  Plane,
  Route as RouteIcon,
  Sparkles,
  Utensils,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const agents = [
  {
    icon: Wallet,
    name: "Budget",
    task: "Balancing €2,800 across stays, food & moments",
  },
  {
    icon: Plane,
    name: "Flights",
    task: "Sketching LON→LIS with a window seat",
  },
  {
    icon: Hotel,
    name: "Hotels",
    task: "Looking for a courtyard guesthouse in Alfama",
  },
  {
    icon: Utensils,
    name: "Restaurants",
    task: "Reserving a tasca for your first night",
  },
  {
    icon: CloudSun,
    name: "Weather",
    task: "Reading 14-day patterns for Sintra coast",
  },
  {
    icon: RouteIcon,
    name: "Routes",
    task: "Drawing scenic train through Cascais",
  },
  {
    icon: CalendarHeart,
    name: "Local events",
    task: "Finding fado nights worth staying up for",
  },
  {
    icon: Backpack,
    name: "Packing",
    task: "Layering for warm days and breezy coast nights",
  },
];

export default function Planning() {
  const [progress, setProgress] = useState<number[]>(agents.map(() => 0));
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      setProgress((prev) =>
        prev.map((p, i) => {
          const speed = 1 + ((i * 7) % 5);
          return Math.min(100, p + speed);
        }),
      );
    }, 220);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (progress.every((p) => p >= 100)) {
      const t = setTimeout(() => router.push("itinerary"), 900);
      return () => clearTimeout(t);
    }
  }, [progress, router]);

  const overall = Math.round(
    progress.reduce((a, b) => a + b, 0) / agents.length,
  );

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary shadow-soft">
            <Sparkles className="h-3.5 w-3.5" />
            Voyager is composing your trip
          </div>
          <h1 className="mx-auto mt-5 max-w-2xl font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            A quiet orchestra is at work.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-ink-soft">
            Eight specialists are shaping your Lisbon journey — flights, stays,
            food, weather, routes, events and what to bring. This usually takes
            under a minute.
          </p>

          <div className="mx-auto mt-8 max-w-md">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-paper-deep">
              <div
                className="h-full rounded-full bg-gradient-ocean transition-all duration-300"
                style={{ width: `${overall}%` }}
              />
            </div>
            <div className="mt-2 font-display text-sm font-semibold text-ink-soft">
              {overall}% complete
            </div>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {agents.map((a, i) => {
            const Icon = a.icon;
            const done = progress[i]! >= 100;
            return (
              <div
                key={a.name}
                className="rounded-3xl bg-paper p-5 shadow-soft transition-all hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl transition-colors ${
                      done
                        ? "bg-nature/15 text-nature"
                        : "bg-primary/8 text-primary"
                    }`}
                  >
                    {done ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="font-display text-sm font-bold text-ink-soft">
                    {Math.round(progress[i]!)}%
                  </span>
                </div>
                <div className="mt-4 font-display text-lg font-bold">
                  {a.name}
                </div>
                <div className="mt-1 min-h-[36px] text-xs leading-relaxed text-ink-soft">
                  {a.task}
                </div>
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-paper-deep">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      done ? "bg-nature" : "bg-gradient-ocean"
                    }`}
                    style={{ width: `${progress[i]}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 grid place-items-center">
          <div className="font-script text-2xl text-ink-soft">
            "Travel is the only thing you buy that makes you richer."
          </div>
        </div>
      </div>
    </AppShell>
  );
}
