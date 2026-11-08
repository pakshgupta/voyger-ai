import { Phone, PhoneCall } from "lucide-react";

import type { EmergencyNumber } from "../types";

/**
 * The emergency numbers for where the trip is, the main one large and
 * first. Every number is a tap-to-call link.
 */
export function EmergencyNumbers({
  country,
  numbers,
  notes = [],
}: {
  country: string | null;
  numbers: EmergencyNumber[];
  notes?: string[];
}) {
  const primary = numbers.find((n) => n.primary) ?? numbers[0];
  const rest = numbers.filter((n) => n !== primary);

  return (
    <section aria-labelledby="sos-heading" className="space-y-3">
      <h2 id="sos-heading" className="text-base font-semibold">
        Emergency numbers{country ? ` in ${country}` : ""}
      </h2>

      {primary && (
        <a
          href={`tel:${primary.number}`}
          className="flex items-center justify-between gap-4 rounded-xl bg-brick-600 px-4 py-3 text-white shadow-soft transition-colors hover:bg-brick-700"
        >
          <span>
            <span className="block text-xs opacity-90">{primary.label}</span>
            <span className="text-2xl font-semibold tabular-nums tracking-wide">
              {primary.number}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold">
            <PhoneCall className="size-4" aria-hidden /> Call
          </span>
        </a>
      )}

      {rest.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {rest.map((n) => (
            <li key={`${n.label}-${n.number}`}>
              <a
                href={`tel:${n.number}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3 py-2 text-sm transition-colors hover:bg-paper"
              >
                <span className="min-w-0 text-ink-soft">{n.label}</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                  <Phone className="size-3.5" aria-hidden />
                  {n.number}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {notes.map((note) => (
        <p key={note} className="caption">
          {note}
        </p>
      ))}
    </section>
  );
}
