"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useMemoryStore } from "@/store/memory/memory.store";

export function MemorySearch() {
  const search = useMemoryStore((state) => state.search);

  const setSearch = useMemoryStore((state) => state.setSearch);

  return (
    <div className="relative w-full">
      <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search trips, countries, cafés, restaurants..."
        className="h-12 rounded-full pl-11 pr-12"
      />

      {search && (
        <Button
          size="icon"
          variant="ghost"
          className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full"
          onClick={() => setSearch("")}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
