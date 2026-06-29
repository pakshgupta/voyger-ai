import { BookOpen, Camera, Heart, MapPin } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { MemoryStats as MemoryStatsType } from "../types";

interface MemoryStatsProps {
  stats: MemoryStatsType;
}

export function MemoryStats({ stats }: MemoryStatsProps) {
  const items = [
    {
      label: "Moments Saved",
      value: stats.moments,
      icon: Camera,
    },
    {
      label: "Cities",
      value: stats.cities,
      icon: MapPin,
    },
    {
      label: "Journal Entries",
      value: stats.journals,
      icon: BookOpen,
    },
    {
      label: "Favorites",
      value: stats.favorites,
      icon: Heart,
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.label} className="rounded-2xl p-5">
            <Icon className="h-5 w-5 text-primary" />

            <div className="mt-3 text-3xl font-bold">{item.value}</div>

            <div className="text-sm text-muted-foreground">{item.label}</div>
          </Card>
        );
      })}
    </section>
  );
}
