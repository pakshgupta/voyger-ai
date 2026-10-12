"use client";

import { Sparkles, Star } from "lucide-react";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { TripSummary } from "@/features/home/types";
import { cn } from "@/lib/utils";
import { useDraftReflection, useSaveReflection } from "@/queries/reflection";

import { memoryErrorMessage } from "../lib/memories";
import type { ReflectionDraft } from "../types";
import { ReflectionBody } from "./ReflectionBody";

interface ReflectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trips: TripSummary[];
}

export function ReflectionDialog({
  open,
  onOpenChange,
  trips,
}: ReflectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Reflect on a trip"
        description="Share what you remember. Voyager will write a reflection for you to review. Nothing is saved until you approve it."
        className="max-w-2xl"
      >
        {open && (
          <ReflectionFlow trips={trips} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReflectionFlow({
  trips,
  onDone,
}: {
  trips: TripSummary[];
  onDone: () => void;
}) {
  const draft = useDraftReflection();
  const save = useSaveReflection();

  const [tripId, setTripId] = useState(trips[0]?._id ?? "");
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState<number | undefined>();
  const [touched, setTouched] = useState(false);
  const [proposal, setProposal] = useState<ReflectionDraft | null>(null);

  const trimmed = notes.trim();
  const notesError = touched && !trimmed ? "Tell Voyager what you remember." : undefined;

  const ask = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);

    if (!trimmed || !tripId) return;

    draft.mutate(
      { tripId, notes: trimmed, ...(rating && { rating }) },
      { onSuccess: setProposal },
    );
  };

  if (draft.isPending) {
    return (
      <div role="status" className="py-10 text-center">
        <Spinner className="mx-auto size-7 text-sunset-600" />
        <p className="mt-4 font-semibold">Voyager is reading your notes…</p>
        <p className="mt-1 text-sm text-ink-soft">
          This usually takes a few seconds.
        </p>
      </div>
    );
  }

  if (proposal) {
    return (
      <div className="space-y-6">
        <Alert variant="info" title="A draft for you to review">
          Not saved yet. Keep it, or go back and change your notes.
        </Alert>

        <ReflectionBody reflection={proposal} rating={rating} />

        {save.isError && (
          <Alert variant="danger">{memoryErrorMessage(save.error)}</Alert>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-5">
          <Button variant="ghost" onClick={onDone}>
            Discard
          </Button>
          <Button variant="outline" onClick={() => setProposal(null)}>
            Edit my notes
          </Button>
          <Button
            loading={save.isPending}
            onClick={() =>
              save.mutate(
                {
                  ...proposal,
                  tripId,
                  generatedBy: "ai",
                  ...(rating && { rating }),
                },
                { onSuccess: onDone },
              )
            }
          >
            Save reflection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={ask} noValidate className="space-y-5">
      {draft.isError && (
        <Alert variant="danger">{memoryErrorMessage(draft.error)}</Alert>
      )}

      <Field label="Which trip?">
        {(control) => (
          <NativeSelect
            {...control}
            value={tripId}
            onChange={(e) => setTripId(e.target.value)}
          >
            {trips.map((trip) => (
              <option key={trip._id} value={trip._id}>
                {trip.title}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>

      <Field
        label="What do you remember?"
        error={notesError}
        hint="Highlights, surprises, what you'd do differently. A few sentences is plenty."
      >
        {(control) => (
          <Textarea
            {...control}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={4000}
            className="min-h-32"
            autoFocus
          />
        )}
      </Field>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">
          How was it overall?{" "}
          <span className="font-normal text-ink-soft">Optional</span>
        </legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
              aria-pressed={rating === n}
              onClick={() => setRating(rating === n ? undefined : n)}
              className="grid size-10 place-items-center rounded-lg outline-none hover:bg-paper-deep focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Star
                className={cn(
                  "size-6",
                  rating && n <= rating
                    ? "fill-gold text-gold"
                    : "text-line-strong",
                )}
                aria-hidden
              />
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" variant="accent" disabled={!tripId}>
          <Sparkles /> Write my reflection
        </Button>
      </div>
    </form>
  );
}
