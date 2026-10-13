import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  type LucideIcon,
} from "lucide-react";

import type { WeatherDay } from "../types";

interface WeatherLook {
  label: string;
  Icon: LucideIcon;
  /** Token-based text colour for the icon. */
  tone: string;
}

/** WMO weather codes, grouped the way a traveler thinks about them. */
export function weatherLook(code: number): WeatherLook {
  if (code === 0) return { label: "Clear", Icon: Sun, tone: "text-gold-700" };
  if (code <= 2)
    return { label: "Partly cloudy", Icon: CloudSun, tone: "text-gold-700" };
  if (code === 3)
    return { label: "Cloudy", Icon: Cloud, tone: "text-ink-soft" };
  if (code <= 48)
    return { label: "Fog", Icon: CloudFog, tone: "text-ink-soft" };
  if (code <= 57)
    return { label: "Drizzle", Icon: CloudDrizzle, tone: "text-ocean-600" };
  if (code <= 67 || (code >= 80 && code <= 82))
    return { label: "Rain", Icon: CloudRain, tone: "text-ocean-700" };
  if (code <= 77 || code === 85 || code === 86)
    return { label: "Snow", Icon: CloudSnow, tone: "text-lagoon-700" };

  return { label: "Storms", Icon: CloudLightning, tone: "text-sunset-700" };
}

/** Forecasts have a rain chance; last-year data only has the amount. */
export const isWet = (day: WeatherDay) =>
  day.precipitationChance !== undefined
    ? day.precipitationChance >= 40 || (day.precipitation ?? 0) >= 5
    : (day.precipitation ?? 0) >= 2;

export function weatherSummary(days: WeatherDay[]) {
  if (!days.length) return null;

  const highs = days.map((d) => d.tempMax);
  const lows = days.map((d) => d.tempMin);

  return {
    high: Math.max(...highs),
    low: Math.min(...lows),
    avgHigh: Math.round(highs.reduce((a, b) => a + b, 0) / highs.length),
    wetDays: days.filter(isWet).length,
  };
}
