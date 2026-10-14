import { BookHeart, Dna, Luggage, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

import type { DiscoverResult } from "../types";

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/**
 * Says exactly what the ideas are based on. A traveler Voyager knows nothing
 * about is told so, with the ways to change that.
 */
export function BasisNote({ result }: { result: DiscoverResult }) {
  const { basis } = result;

  if (!result.personalized) {
    return (
      <section className="rounded-2xl border border-lagoon-100 bg-lagoon-50/70 p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">
          Voyager doesn&rsquo;t know your taste yet
        </h2>
        <p className="mt-1 max-w-2xl text-ink-soft">
          These are good places to visit in the coming months. Give Voyager
          something to learn from and Discover becomes about you.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={ROUTES.MEMORIES}>
              <BookHeart /> Add a memory
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={ROUTES.PLANNER}>
              <Luggage /> Plan a trip
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={ROUTES.TRAVEL_DNA}>
              <Dna /> Discover your Travel DNA
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  const parts = [
    basis.trips && plural(basis.trips, "trip"),
    basis.memories && plural(basis.memories, "memory", "memories"),
    basis.reflections && plural(basis.reflections, "reflection"),
    basis.hasTravelDna && "your Travel DNA",
  ].filter((part): part is string => Boolean(part));

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
      <Sparkles className="size-4 text-sunset-600" aria-hidden />
      <span>Chosen from</span>
      {parts.map((part) => (
        <span
          key={part}
          className="rounded-full bg-sunset-50 px-2.5 py-0.5 font-semibold text-sunset-800"
        >
          {part}
        </span>
      ))}
    </p>
  );
}
