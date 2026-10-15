"use client";

import { Hourglass, Sparkles } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useShiftDay } from "@/queries/today";

import { RethinkDialog } from "./RethinkDialog";

const MENU_ITEM =
  "flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-sm font-medium outline-none data-[highlighted]:bg-paper-deep";

/**
 * For when the day doesn't go to plan: push what's left later, or ask
 * Voyager to reshape it.
 */
export function DayActions({
  tripId,
  dayId,
  now,
}: {
  tripId: string;
  dayId: string;
  /** "HH:mm" at the destination. */
  now: string;
}) {
  const shift = useShiftDay();
  const [rethinking, setRethinking] = useState(false);

  const push = (by: number) =>
    shift.mutate(
      { tripId, dayId, now, by },
      {
        onSuccess: () =>
          toast(`The rest of today moved ${by} minutes later`, {
            description: "Pinned plans stayed where they were.",
          }),
        onError: () => toast.error("That didn't save. Try again?"),
      },
    );

  return (
    <div className="flex flex-wrap gap-2">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button variant="outline" size="sm" loading={shift.isPending}>
            <Hourglass /> Running late
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            className="z-50 min-w-52 rounded-2xl border border-line bg-popover p-1.5 shadow-lift"
          >
            <DropdownMenu.Label className="px-3 py-1.5 text-xs font-semibold text-ink-mute">
              Push the rest of today by
            </DropdownMenu.Label>
            {[15, 30, 60].map((by) => (
              <DropdownMenu.Item
                key={by}
                className={MENU_ITEM}
                onSelect={() => push(by)}
              >
                {by === 60 ? "1 hour" : `${by} minutes`}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Button variant="outline" size="sm" onClick={() => setRethinking(true)}>
        <Sparkles className="text-sunset-700" /> Rethink my day
      </Button>

      <RethinkDialog
        open={rethinking}
        onOpenChange={setRethinking}
        tripId={tripId}
        dayId={dayId}
        now={now}
      />
    </div>
  );
}
