import { Sparkles } from "lucide-react";

import { plural } from "@/features/home/lib/trips";

import {
  formatMoney,
  parsePlanningNotes,
  totalCosts,
  type FlatDay,
  type NoteSection,
} from "../lib/itinerary";
import type { Itinerary } from "../types";

export function TripSummaryCard({
  itinerary,
  days,
}: {
  itinerary: Itinerary;
  days: FlatDay[];
}) {
  const activities = days.flatMap((d) => d.activities);
  const costs = totalCosts(activities);

  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <h2 className="heading-3">At a glance</h2>

      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Days</dt>
          <dd className="font-semibold">{days.length}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Activities</dt>
          <dd className="font-semibold">{activities.length}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Travelers</dt>
          <dd className="font-semibold">
            {plural(itinerary.trip.totalTravelers, "person", "people")}
          </dd>
        </div>

        {costs.length > 0 && (
          <div className="border-t border-line pt-3">
            <dt className="text-ink-soft">Estimated activity costs</dt>
            {costs.map(({ currency, amount }) => (
              <dd key={currency} className="mt-1 font-display text-2xl">
                {formatMoney(amount, currency)}
              </dd>
            ))}
            <dd className="caption mt-1">
              Rough estimates from the plan, not bookings or quotes.
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function PlannerNotes({ notes }: { notes: string | null }) {
  return <PlannerNotesView sections={parsePlanningNotes(notes)} raw={notes} />;
}

/** Sections to list, or `null` to show `raw` as plain text instead. */
export function PlannerNotesView({
  sections,
  raw = null,
}: {
  sections: NoteSection[] | null;
  raw?: string | null;
}) {
  if (sections && sections.length === 0) return null;

  return (
    <section className="rounded-2xl border border-sunset-100 bg-sunset-50 p-5">
      <p className="eyebrow flex items-center gap-1.5 text-sunset-700">
        <Sparkles className="size-3.5" aria-hidden /> From Voyager
      </p>

      {sections ? (
        <div className="mt-3 space-y-4">
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className="text-sm font-semibold text-foreground">
                {section.title}
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-ink-soft marker:text-sunset-500">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-line text-sm text-ink-soft">
          {raw}
        </p>
      )}
    </section>
  );
}
