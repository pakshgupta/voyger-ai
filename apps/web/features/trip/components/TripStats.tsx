import { CloudSun, Coins, Wallet } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { TripResponse } from "../types";

interface TripStatsProps {
  trip: TripResponse;
}

export function TripStats({ trip }: TripStatsProps) {
  const items = [
    {
      label: "Weather",

      value: `${trip.weather.temperature}°`,

      subtitle: trip.weather.condition,

      icon: CloudSun,
    },

    {
      label: "Spent",

      value: `${trip.budget.currency}${trip.budget.spent.toLocaleString()}`,

      subtitle: "Current",

      icon: Wallet,
    },

    {
      label: "Remaining",

      value: `${trip.budget.currency}${trip.budget.remaining.toLocaleString()}`,

      subtitle: "Budget",

      icon: Coins,
    },
  ];

  return (
    <section className="grid gap-6 md:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.label} className="rounded-[28px] p-6">
            <Icon className="h-6 w-6 text-primary" />

            <div className="mt-5 text-4xl font-bold">{item.value}</div>

            <div className="mt-2 font-medium">{item.label}</div>

            <div className="text-sm text-muted-foreground">{item.subtitle}</div>
          </Card>
        );
      })}
    </section>
  );
}
