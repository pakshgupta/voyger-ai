import { format, parseISO } from "date-fns";
import { Droplets } from "lucide-react";

import { cn } from "@/lib/utils";

import { isWet, weatherLook } from "../lib/weather";
import type { WeatherDay, WeatherOutlook } from "../types";

/** One small weather badge: icon, high/low, and rain when it matters. */
export function WeatherBadge({
  day,
  className,
}: {
  day: WeatherDay;
  className?: string;
}) {
  const { Icon, label, tone } = weatherLook(day.code);

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-sm", className)}
      title={label}
    >
      <Icon className={cn("size-4", tone)} aria-hidden />
      <span className="sr-only">{label}, </span>
      <span className="font-semibold tabular-nums">{day.tempMax}°</span>
      <span className="text-ink-soft tabular-nums">{day.tempMin}°</span>
    </span>
  );
}

/** Day-by-day weather across the trip, scrollable on small screens. */
export function WeatherStrip({ outlook }: { outlook: WeatherOutlook }) {
  if (outlook.status !== "ok" || !outlook.items.length) return null;

  const max = Math.max(...outlook.items.map((d) => d.tempMax));
  const min = Math.min(...outlook.items.map((d) => d.tempMin));
  const span = Math.max(1, max - min);

  return (
    <section aria-labelledby="weather-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="weather-heading" className="heading-3">
          {outlook.basis === "forecast" ? "Weather forecast" : "Weather guide"}
        </h2>
        {outlook.note && <p className="caption">{outlook.note}</p>}
      </div>

      <ol className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {outlook.items.map((day) => {
          const { Icon, label, tone } = weatherLook(day.code);
          // The bar shows where the day's range sits within the whole trip.
          const left = ((day.tempMin - min) / span) * 100;
          const width = Math.max(8, ((day.tempMax - day.tempMin) / span) * 100);

          return (
            <li
              key={day.date}
              className="flex w-[5.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-line bg-card px-2 py-3 text-center shadow-soft"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                {format(parseISO(day.date), "EEE d")}
              </span>
              <Icon className={cn("size-7", tone)} aria-hidden />
              <span className="sr-only">{label}</span>
              <span className="text-sm tabular-nums">
                <span className="font-semibold">{day.tempMax}°</span>{" "}
                <span className="text-ink-soft">{day.tempMin}°</span>
              </span>
              <span
                aria-hidden
                className="relative h-1.5 w-full rounded-full bg-paper-deep"
              >
                <span
                  className="absolute inset-y-0 rounded-full bg-gradient-to-r from-ocean-300 to-sunset-400"
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 text-xs",
                  isWet(day) ? "font-semibold text-ocean-700" : "text-ink-mute",
                )}
              >
                <Droplets className="size-3" aria-hidden />
                {day.precipitationChance !== undefined
                  ? `${day.precipitationChance}%`
                  : `${(day.precipitation ?? 0).toFixed(0)} mm`}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
