import { BellRing } from "lucide-react";

import type { TodayReminder } from "../types";

const KIND: Record<string, string> = {
  trip_eve: "The evening before",
  daily_brief: "Morning brief",
  trip_reflection: "After the trip",
};

function whenAt(iso: string, timeZone: string | null) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timeZone ?? "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/** What Voyager will send, in the destination's time. */
export function ReminderList({
  reminders,
  timeZone,
  place,
  limit = 4,
}: {
  reminders: TodayReminder[];
  timeZone: string | null;
  place: string;
  limit?: number;
}) {
  const upcoming = reminders
    .filter((r) => r.status === "scheduled")
    .slice(0, limit);

  return (
    <section
      aria-labelledby="reminders-heading"
      className="rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-center gap-2">
        <BellRing className="size-4 text-ocean-700" aria-hidden />
        <h2 id="reminders-heading" className="heading-3">
          Voyager will remind you
        </h2>
      </div>

      {upcoming.length ? (
        <>
          <ul className="mt-4 space-y-3">
            {upcoming.map((r) => (
              <li key={r._id} className="text-sm">
                <p className="font-semibold text-foreground">{r.event}</p>
                <p className="text-ink-soft">
                  {KIND[r.type] ?? "Reminder"} ·{" "}
                  <time dateTime={r.triggerAt}>
                    {whenAt(r.triggerAt, timeZone)}
                  </time>
                </p>
              </li>
            ))}
          </ul>
          <p className="caption mt-4">
            Times are {timeZone ? `${place} time` : "UTC"}. Reminders appear
            under the bell at the top of the app.
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-ink-soft">
          Nothing more scheduled for this trip.
        </p>
      )}
    </section>
  );
}
