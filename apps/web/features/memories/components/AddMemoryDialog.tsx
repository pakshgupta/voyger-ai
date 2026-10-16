"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { TripSummary } from "@/features/home/types";
import { cn } from "@/lib/utils";
import { useCreateMemory } from "@/queries/memory";

import {
  MAX_TAGS,
  MEMORY_KINDS,
  memoryErrorMessage,
  parseTags,
} from "../lib/memories";
import type { MemoryType } from "../types";

interface AddMemoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trips: TripSummary[];
  /** Called after a memory is saved (before the dialog closes). */
  onSaved?: () => void;
}

export function AddMemoryDialog({
  open,
  onOpenChange,
  trips,
  onSaved,
}: AddMemoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Add a memory"
        description="Voyager uses your memories to make plans that feel like yours."
      >
        {/* Mounted only while open, so the form resets every time. */}
        {open && (
          <AddMemoryForm
            trips={trips}
            onSaved={onSaved}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddMemoryForm({
  trips,
  onSaved,
  onDone,
}: {
  trips: TripSummary[];
  onSaved?: () => void;
  onDone: () => void;
}) {
  const create = useCreateMemory();

  const [type, setType] = useState<MemoryType>("episodic");
  const [observation, setObservation] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [tripId, setTripId] = useState("");
  const [touched, setTouched] = useState(false);

  const trimmed = observation.trim();
  const observationError =
    touched && !trimmed ? "Write a sentence or two to remember." : undefined;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);

    if (!trimmed) return;

    create.mutate(
      {
        type,
        source: "user",
        observation: trimmed,
        tags: parseTags(tagsRaw),
        ...(tripId && { tripId }),
      },
      {
        onSuccess: () => {
          onSaved?.();
          onDone();
        },
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {create.isError && (
        <Alert variant="danger">{memoryErrorMessage(create.error)}</Alert>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">What kind of memory?</legend>

        <div className="grid gap-2 sm:grid-cols-2">
          {MEMORY_KINDS.map((kind) => (
            <label
              key={kind.type}
              className={cn(
                "flex cursor-pointer flex-col rounded-xl border p-3 transition-colors",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                type === kind.type
                  ? "border-ocean-700 bg-ocean-50"
                  : "border-line-strong bg-card hover:bg-paper-deep",
              )}
            >
              <input
                type="radio"
                name="memory-kind"
                value={kind.type}
                checked={type === kind.type}
                onChange={() => setType(kind.type)}
                className="sr-only"
              />
              <span className="text-sm font-semibold">{kind.label}</span>
              <span className="mt-0.5 text-xs text-ink-soft">{kind.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field
        label="What do you want to remember?"
        error={observationError}
        hint={`${observation.length}/4000`}
      >
        {(control) => (
          <Textarea
            {...control}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            maxLength={4000}
            placeholder="Sunrise at Fushimi Inari was worth the 5am alarm."
            autoFocus
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tags (optional)" hint={`Comma separated, up to ${MAX_TAGS}.`}>
          {(control) => (
            <Input
              {...control}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="food, sunrise"
            />
          )}
        </Field>

        <Field label="Trip (optional)">
          {(control) => (
            <NativeSelect
              {...control}
              value={tripId}
              onChange={(e) => setTripId(e.target.value)}
            >
              <option value="">Not linked to a trip</option>
              {trips.map((trip) => (
                <option key={trip._id} value={trip._id}>
                  {trip.destination
                    ? `${trip.title} · ${trip.destination}`
                    : trip.title}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={create.isPending}>
          Save memory
        </Button>
      </div>
    </form>
  );
}
