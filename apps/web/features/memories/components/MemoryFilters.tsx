"use client";

import { Button } from "@/components/ui/button";

import { useMemoryStore } from "@/store/memory/memory.store";

const filters = [
  "All",
  "Favorites",
  "Solo",
  "Friends",
  "Family",
  "Food",
  "Nature",
  "Photography",
];

export function MemoryFilters() {
  const selected = useMemoryStore((state) => state.selectedCollection);

  const setSelected = useMemoryStore((state) => state.setSelectedCollection);

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {filters.map((filter) => (
        <Button
          key={filter}
          variant={selected === filter ? "default" : "outline"}
          className="rounded-full whitespace-nowrap"
          onClick={() => setSelected(selected === filter ? null : filter)}
        >
          {filter}
        </Button>
      ))}
    </div>
  );
}
