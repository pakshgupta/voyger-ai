"use client";

import { Pin } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { formatClock, toMinutes, type PlanItem } from "../../lib/day-layout";

/** Fix a plan to an exact time: a booking, a tour, a table. */
export function PinTimeDialog({
  item,
  onClose,
  onPin,
}: {
  item: PlanItem | null;
  onClose: () => void;
  onPin: (item: PlanItem, minutes: number) => void;
}) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title="Pin a time"
        description="Pinned plans stay put. Everything else on the day flows around them."
        className="max-w-md"
      >
        {item && <PinForm item={item} onPin={onPin} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function PinForm({
  item,
  onPin,
  onClose,
}: {
  item: PlanItem;
  onPin: (item: PlanItem, minutes: number) => void;
  onClose: () => void;
}) {
  const [time, setTime] = useState(formatClock(item.pinnedAt ?? item.start));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\d{2}:\d{2}$/.test(time)) return;
        onPin(item, toMinutes(time));
        onClose();
      }}
      className="space-y-5"
    >
      <p className="font-semibold">{item.title}</p>

      <Field label="Time" hint="Local time at your destination.">
        {(props) => (
          <Input
            {...props}
            type="time"
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-40 tabular-nums"
          />
        )}
      </Field>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <Pin /> Pin at {time}
        </Button>
      </div>
    </form>
  );
}
