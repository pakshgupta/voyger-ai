import type { Memory } from "../types";
import { MemoryCard } from "./MemoryCard";

export function MemoryGrid({ memories }: { memories: Memory[] }) {
  return (
    <section className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#2563EB]">
            Your Memory Book
          </p>

          <h2 className="mt-3 text-4xl font-bold tracking-tight">
            Every journey tells
            <br />
            another chapter.
          </h2>

          <p className="mt-4 max-w-2xl text-muted-foreground">
            Voyager remembers more than places. It remembers the moments,
            feelings and stories that made each journey unforgettable.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {memories.map((memory) => (
          <MemoryCard key={memory.id} memory={memory} />
        ))}
      </div>
    </section>
  );
}
