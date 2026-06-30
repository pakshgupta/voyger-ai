import Image from "next/image";

import { Card } from "@/components/ui/card";

import type { MemoryBookPerson } from "../types";

interface PeopleSectionProps {
  people: MemoryBookPerson[];
}

export function PeopleSection({ people }: PeopleSectionProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">People</h2>

        <p className="mt-2 text-muted-foreground">
          The people who shared this journey.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {people.map((person) => (
          <Card key={person.id} className="rounded-[28px] p-6 text-center">
            <Image
              src={person.avatar}
              alt={person.name}
              width={120}
              height={120}
              className="mx-auto rounded-full object-cover"
            />

            <h3 className="mt-5 text-xl font-bold">{person.name}</h3>

            <p className="text-muted-foreground">{person.relationship}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
