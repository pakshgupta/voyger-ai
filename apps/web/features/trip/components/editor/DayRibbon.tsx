import { cn } from "@/lib/utils";

import { durationLabel, formatClock, type PlanItem } from "../../lib/day-layout";
import { SLOT_LOOK } from "./slot-look";

const FROM = 6 * 60;
const TO = 24 * 60;
const SPAN = TO - FROM;
const HOURS = [6, 9, 12, 15, 18, 21];

/**
 * The shape of the day at a glance: plans as blocks on a 6:00-24:00 line,
 * tinted by part of the day, with the free time left over.
 */
export function DayRibbon({ items }: { items: PlanItem[] }) {
  const active = items.filter((i) => i.active);
  const busy = active.reduce((sum, i) => sum + i.duration, 0);
  const free = Math.max(0, SPAN - busy);

  return (
    <figure className="space-y-2">
      <div className="relative h-9 overflow-hidden rounded-xl bg-paper-deep">
        {HOURS.map((h) => (
          <span
            key={h}
            aria-hidden
            className="absolute inset-y-0 w-px bg-line"
            style={{ left: `${((h * 60 - FROM) / SPAN) * 100}%` }}
          />
        ))}

        {active.map((item) => {
          const left = Math.max(0, (item.start - FROM) / SPAN) * 100;
          const width = Math.max(1.2, (item.duration / SPAN) * 100);

          return (
            <span
              key={item.id}
              title={`${formatClock(item.start)} ${item.title} (${durationLabel(item.duration)})`}
              className={cn(
                "absolute inset-y-1.5 rounded-md transition-all duration-500 ease-out",
                SLOT_LOOK[item.timeOfDay].ribbon,
                item.pinnedAt !== null && "ring-2 ring-foreground/70",
                item.clashesWith && "bg-brick-600",
              )}
              style={{ left: `${left}%`, width: `${width}%` }}
            />
          );
        })}
      </div>

      <figcaption className="flex justify-between text-[0.6875rem] font-semibold tabular-nums text-ink-mute">
        {HOURS.map((h) => (
          <span key={h}>{String(h).padStart(2, "0")}:00</span>
        ))}
        <span className="sr-only">
          {active.length} plans, about {durationLabel(busy)} planned and{" "}
          {durationLabel(free)} free.
        </span>
      </figcaption>
    </figure>
  );
}
