import { cn } from "@/lib/utils";

import { CATEGORY_META, byScore, type TraitChange } from "../lib/dna";
import type { ProposedTrait, TravelDNATrait } from "../types";

function ChangeTag({ change }: { change: TraitChange }) {
  switch (change.kind) {
    case "new":
      return (
        <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-foreground">
          New
        </span>
      );
    case "up":
      return (
        <span className="rounded-full bg-moss-50 px-2 py-0.5 text-xs font-semibold text-moss-700">
          Up {change.by}
        </span>
      );
    case "down":
      return (
        <span className="rounded-full bg-paper-deep px-2 py-0.5 text-xs font-semibold text-ink-soft">
          Down {change.by}
        </span>
      );
    case "same":
      return (
        <span className="rounded-full bg-paper-deep px-2 py-0.5 text-xs font-semibold text-ink-soft">
          Unchanged
        </span>
      );
  }
}

interface TraitListProps<T extends TravelDNATrait> {
  traits: T[];
  /** Highlights the top three as "strongest". */
  highlightTop?: boolean;
  /** Per-trait change tag, for comparing a proposal with what is saved. */
  changeOf?: (trait: T) => TraitChange;
}

export function TraitList<T extends TravelDNATrait | ProposedTrait>({
  traits,
  highlightTop = false,
  changeOf,
}: TraitListProps<T>) {
  const sorted = byScore(traits);

  return (
    <ul className="space-y-5">
      {sorted.map((trait, index) => {
        const meta = CATEGORY_META[trait.category];
        const Icon = meta.icon;
        const top = highlightTop && index < 3;
        const evidence = "evidence" in trait ? trait.evidence : null;

        return (
          <li key={trait.category} className="flex gap-4">
            <span
              aria-hidden
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-xl",
                top
                  ? "bg-lagoon-50 text-lagoon-700"
                  : "bg-ocean-50 text-ocean-700",
              )}
            >
              <Icon className="size-5" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{meta.label}</span>
                {changeOf && <ChangeTag change={changeOf(trait)} />}
                <span className="ml-auto font-display text-lg font-medium tabular-nums">
                  {trait.score}
                </span>
              </div>

              <div
                role="meter"
                aria-label={`${meta.label}: ${trait.score} out of 100`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={trait.score}
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-paper-deep"
              >
                <div
                  className={cn(
                    "h-full rounded-full",
                    top ? "bg-lagoon-600" : "bg-ocean-600",
                  )}
                  style={{ width: `${trait.score}%` }}
                />
              </div>

              {evidence && (
                <p className="mt-2 text-sm text-ink-soft">{evidence}</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
