"use client";

import { Plus, Sparkles, Star } from "lucide-react";
import { Tabs } from "radix-ui";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { VenuePhoto } from "@/features/planner/components/VenuePhoto";
import type { Venue } from "@/features/planner/lib/picks";
import { cn } from "@/lib/utils";

import { SLOTS, durationLabel, toMinutes } from "../../lib/day-layout";
import type { TimeOfDay } from "../../types";

export interface PlanDraft {
  title: string;
  description?: string;
  timeOfDay: TimeOfDay;
  pinnedAt: number | null;
  duration: number;
}

const TAB =
  "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-semibold text-ink-soft outline-none data-[state=active]:border-ocean-700 data-[state=active]:text-ocean-800 focus-visible:outline-2 focus-visible:outline-ring";

/** What Voyager knows about a venue, as a line for the plan. */
function describe(venue: Venue): string {
  if (venue.kind === "restaurant" && venue.cuisines?.length) {
    return venue.cuisines.slice(0, 3).join(", ");
  }
  return "address" in venue ? (venue.address ?? "") : "";
}

function IdeaGrid({
  ideas,
  onPick,
}: {
  ideas: Venue[];
  onPick: (venue: Venue) => void;
}) {
  if (!ideas.length) {
    return (
      <p className="py-8 text-center text-sm text-ink-soft">
        Every place Voyager found is already in your plan. Add your own instead.
      </p>
    );
  }

  return (
    <ul className="grid max-h-[50dvh] grid-cols-1 gap-3 overflow-y-auto p-0.5 sm:grid-cols-2">
      {ideas.map((venue) => (
        <li key={`${venue.kind}-${venue.id}`}>
          <button
            type="button"
            onClick={() => onPick(venue)}
            className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-2.5 text-left outline-none transition-colors hover:border-ocean-300 hover:bg-ocean-50/50 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <VenuePhoto
              src={venue.photoUrl}
              kind={venue.kind}
              className="size-16 shrink-0 rounded-xl"
            />
            <span className="min-w-0 flex-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
                {venue.kind === "restaurant" ? "Food" : "Sight"}
              </span>
              <span className="block truncate font-semibold">{venue.name}</span>
              {venue.rating ? (
                <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
                  <Star
                    className="size-3 fill-gold-300 text-gold-700"
                    aria-hidden
                  />
                  {venue.rating.toFixed(1)}
                </span>
              ) : null}
            </span>
            <Plus
              className="size-5 shrink-0 text-ink-mute transition-colors group-hover:text-ocean-700"
              aria-hidden
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

function OwnPlanForm({
  initialSlot,
  onSubmit,
}: {
  initialSlot: TimeOfDay;
  onSubmit: (draft: PlanDraft) => void;
}) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [slot, setSlot] = useState<TimeOfDay>(initialSlot);
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(60);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim().length < 2) return;
        onSubmit({
          title: title.trim(),
          description: notes.trim() || undefined,
          timeOfDay: slot,
          pinnedAt: time ? toMinutes(time) : null,
          duration,
        });
      }}
    >
      <Field label="What are you doing?">
        {(props) => (
          <Input
            {...props}
            required
            minLength={2}
            maxLength={120}
            placeholder="Cooking class, meet Ana for coffee…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Part of the day">
          {(props) => (
            <NativeSelect
              {...props}
              value={slot}
              onChange={(e) => setSlot(e.target.value as TimeOfDay)}
            >
              {SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>

        <Field label="Exact time" hint="Optional: pins it.">
          {(props) => (
            <Input
              {...props}
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          )}
        </Field>

        <Field label="How long">
          {(props) => (
            <NativeSelect
              {...props}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              {[30, 45, 60, 90, 120, 180, 240].map((m) => (
                <option key={m} value={m}>
                  {durationLabel(m)}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      <Field label="Notes" hint="Optional.">
        {(props) => (
          <Textarea
            {...props}
            rows={2}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        )}
      </Field>

      <div className="flex justify-end">
        <Button type="submit">
          <Plus /> Add to the day
        </Button>
      </div>
    </form>
  );
}

/**
 * Add a plan to a day, from Voyager's ideas or your own. In swap mode the
 * pick replaces a plan and keeps its time.
 */
export function AddPlanDialog({
  open,
  onOpenChange,
  mode,
  replacing,
  initialSlot,
  ideas,
  onAdd,
  onSwap,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "swap";
  replacing?: string;
  initialSlot: TimeOfDay;
  ideas: Venue[];
  onAdd: (draft: PlanDraft) => void;
  onSwap: (title: string, description?: string) => void;
}) {
  const pickIdea = (venue: Venue) => {
    const description = describe(venue) || undefined;

    if (mode === "swap") onSwap(venue.name, description);
    else
      onAdd({
        title: venue.name,
        description,
        timeOfDay: initialSlot,
        pinnedAt: null,
        duration: venue.kind === "restaurant" ? 90 : 60,
      });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={mode === "swap" ? "Swap this plan" : "Add to your day"}
        description={
          mode === "swap"
            ? `Replace "${replacing}" and keep its time.`
            : "Pick one of the places Voyager found for this trip, or add your own."
        }
        className="max-w-2xl"
      >
        <Tabs.Root defaultValue="ideas">
          <Tabs.List
            aria-label="Where the plan comes from"
            className="mb-4 flex gap-1 border-b border-line"
          >
            <Tabs.Trigger value="ideas" className={TAB}>
              <Sparkles className="mr-1.5 inline size-4" aria-hidden />
              Voyager&apos;s ideas
            </Tabs.Trigger>
            <Tabs.Trigger value="own" className={cn(TAB)}>
              Your own
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="ideas" className="outline-none">
            <IdeaGrid ideas={ideas} onPick={pickIdea} />
          </Tabs.Content>

          <Tabs.Content value="own" className="outline-none">
            {mode === "swap" ? (
              <SwapOwnForm
                onSubmit={(title, description) => {
                  onSwap(title, description);
                  onOpenChange(false);
                }}
              />
            ) : (
              <OwnPlanForm
                initialSlot={initialSlot}
                onSubmit={(draft) => {
                  onAdd(draft);
                  onOpenChange(false);
                }}
              />
            )}
          </Tabs.Content>
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  );
}

function SwapOwnForm({
  onSubmit,
}: {
  onSubmit: (title: string, description?: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim().length >= 2)
          onSubmit(title.trim(), notes.trim() || undefined);
      }}
    >
      <Field label="Instead, I'll…">
        {(props) => (
          <Input
            {...props}
            required
            minLength={2}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
      </Field>
      <Field label="Notes" hint="Optional.">
        {(props) => (
          <Textarea
            {...props}
            rows={2}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        )}
      </Field>
      <div className="flex justify-end">
        <Button type="submit">Swap it in</Button>
      </div>
    </form>
  );
}
