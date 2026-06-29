import type { MemoryEntry } from "../types";
import { MemoryTimelineCard } from "./MemoryTimelineCard";

interface MemoryTimelineProps {
  timeline: MemoryEntry[];
}

export function MemoryTimeline({ timeline }: MemoryTimelineProps) {
  return (
    <ol className="space-y-12">
      {timeline.map((memory, index) => (
        <MemoryTimelineCard
          key={memory.id}
          memory={memory}
          reverse={index % 2 === 1}
        />
      ))}
    </ol>
  );
}
