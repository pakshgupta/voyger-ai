import { Card } from "@/components/ui/card";

import type { MemoryBookJournal } from "../types";

interface JournalSectionProps {
  journal: MemoryBookJournal[];
}

export function JournalSection({ journal }: JournalSectionProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Journal</h2>

        <p className="mt-2 text-muted-foreground">
          Thoughts captured during the trip.
        </p>
      </div>

      <div className="space-y-6">
        {journal.map((entry) => (
          <Card key={entry.id} className="rounded-[30px] p-8">
            <div className="text-sm font-semibold text-primary">
              {entry.date}
            </div>

            <h3 className="mt-3 text-2xl font-bold">{entry.title}</h3>

            <p className="mt-5 text-lg leading-9 text-muted-foreground">
              {entry.content}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}
