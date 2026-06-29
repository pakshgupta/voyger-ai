"use client";

import { Grid2x2, LayoutList, Map, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useMemoryStore } from "@/store/memory/memory.store";

import type { MemoryView } from "../types";

const views: {
  value: MemoryView;
  label: string;
  icon: React.ElementType;
}[] = [
  {
    value: "timeline",
    label: "Timeline",
    icon: LayoutList,
  },
  {
    value: "gallery",
    label: "Gallery",
    icon: Grid2x2,
  },
  {
    value: "map",
    label: "Map",
    icon: Map,
  },
  {
    value: "collections",
    label: "Collections",
    icon: Sparkles,
  },
];

export function MemoryViewSwitcher() {
  const view = useMemoryStore((state) => state.view);

  const setView = useMemoryStore((state) => state.setView);

  return (
    <div className="flex flex-wrap gap-2">
      {views.map((item) => {
        const Icon = item.icon;

        return (
          <Button
            key={item.value}
            variant={view === item.value ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setView(item.value)}
          >
            <Icon className="mr-2 h-4 w-4" />

            {item.label}
          </Button>
        );
      })}
    </div>
  );
}
