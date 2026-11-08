import {
  Cross,
  Navigation,
  Phone,
  Pill,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type { HelpKind, HelpPlace, TripSafety } from "../types";

const KINDS: { kind: HelpKind; title: string; Icon: LucideIcon }[] = [
  { kind: "hospital", title: "Hospitals", Icon: Cross },
  { kind: "police", title: "Police", Icon: ShieldAlert },
  { kind: "pharmacy", title: "Pharmacies", Icon: Pill },
];

function Place({ place }: { place: HelpPlace }) {
  return (
    <li className="space-y-1 px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-sm font-semibold">
          {place.name}
          {place.emergency && (
            <span className="ml-1.5 rounded bg-brick-50 px-1 py-0.5 text-[0.6875rem] font-medium text-brick-700">
              Emergency dept.
            </span>
          )}
        </p>
        <span className="shrink-0 text-xs tabular-nums text-ink-soft">
          {place.km} km
        </span>
      </div>
      {place.localName && (
        <p className="text-xs text-ink-soft" lang="und">
          {place.localName}
        </p>
      )}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {place.phone && (
          <a
            href={`tel:${place.phone.replace(/\s/g, "")}`}
            className="inline-flex items-center gap-1 font-medium text-ocean-700 hover:underline"
          >
            <Phone className="size-3" aria-hidden /> {place.phone}
          </a>
        )}
        <a
          href={place.mapUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-ocean-700 hover:underline"
        >
          <Navigation className="size-3" aria-hidden /> Directions
        </a>
        {place.open24h && <span className="text-moss-700">Open 24 hours</span>}
      </div>
    </li>
  );
}

/** Hospitals, police and pharmacies nearest where the traveler stays. */
export function HelpNearby({
  around,
  nearby,
}: Pick<TripSafety, "around" | "nearby">) {
  if (!around) {
    return (
      <p className="text-sm text-ink-soft">
        We couldn&apos;t place this trip on the map, so nearby help isn&apos;t
        shown. The emergency numbers above still work.
      </p>
    );
  }

  return (
    <section aria-labelledby="nearby-heading" className="space-y-3">
      <div>
        <h2 id="nearby-heading" className="text-base font-semibold">
          Help near {around.label}
        </h2>
        <p className="caption">
          From OpenStreetMap. Small towns&apos; chemists and clinics are often
          not on the map: your stay will know the nearest one.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {KINDS.map(({ kind, title, Icon }) => (
          <div
            key={kind}
            className="overflow-hidden rounded-xl border border-line bg-card"
          >
            <h3 className="flex items-center gap-1.5 border-b border-line bg-paper px-3 py-2 text-sm font-semibold">
              <Icon
                className={cn(
                  "size-4",
                  kind === "hospital" ? "text-brick-700" : "text-ocean-700",
                )}
                aria-hidden
              />
              {title}
            </h3>
            {nearby[kind].length ? (
              <ul className="divide-y divide-line">
                {nearby[kind].map((place) => (
                  <Place key={place.name} place={place} />
                ))}
              </ul>
            ) : (
              <p className="px-3 py-3 text-xs text-ink-soft">
                None found within 15 km on the map.
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
