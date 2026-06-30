import { CloudRain, Droplets, Wind } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { Weather } from "../types";

interface CurrentWeatherProps {
  weather: Weather;
}

export function CurrentWeather({ weather }: CurrentWeatherProps) {
  return (
    <Card className="rounded-[32px] p-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-muted-foreground">Current Weather</div>

          <div className="mt-3 text-5xl font-bold">{weather.temperature}°</div>

          <div className="mt-2 text-lg">{weather.condition}</div>
        </div>

        <CloudRain className="h-16 w-16 text-primary" />
      </div>

      <div className="mt-8 grid grid-cols-2 gap-6">
        <div className="flex items-center gap-3">
          <Droplets className="h-5 w-5 text-primary" />

          <div>
            <div className="font-semibold">{weather.humidity}%</div>

            <div className="text-sm text-muted-foreground">Humidity</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Wind className="h-5 w-5 text-primary" />

          <div>
            <div className="font-semibold">{weather.wind} km/h</div>

            <div className="text-sm text-muted-foreground">Wind</div>
          </div>
        </div>
      </div>
    </Card>
  );
}
