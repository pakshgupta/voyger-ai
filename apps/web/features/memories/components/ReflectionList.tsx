"use client";

import { format } from "date-fns";
import { NotebookPen, Star, Trash2 } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useDeleteReflection } from "@/queries/reflection";

import { memoryErrorMessage, moodLabel } from "../lib/memories";
import type { Reflection } from "../types";
import { ReflectionBody } from "./ReflectionBody";

interface ReflectionListProps {
  reflections?: Reflection[];
  tripTitles: Map<string, string>;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  canReflect: boolean;
  onReflect: () => void;
}

export function ReflectionList({
  reflections,
  tripTitles,
  isLoading,
  isError,
  onRetry,
  canReflect,
  onReflect,
}: ReflectionListProps) {
  const [open, setOpen] = useState<Reflection | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Reflection | null>(null);
  const remove = useDeleteReflection();

  if (isLoading) {
    return (
      <div aria-busy className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="We couldn't load your reflections"
        onRetry={onRetry}
        className="py-10"
      />
    );
  }

  if (!reflections?.length) {
    return (
      <EmptyState
        icon={<NotebookPen />}
        title="No reflections yet"
        description={
          canReflect
            ? "After a trip, share what you remember and Voyager will write it up for you to keep."
            : "Once you have a trip, you can reflect on it here."
        }
        action={
          canReflect ? (
            <Button variant="accent" onClick={onReflect}>
              Reflect on a trip
            </Button>
          ) : undefined
        }
        className="py-12"
      />
    );
  }

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {reflections.map((reflection) => (
          <li key={reflection._id}>
            <article className="flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <Badge variant="fresh">{moodLabel(reflection.mood)}</Badge>
                <div className="flex items-center gap-1">
                  {reflection.rating ? (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-gold-700">
                      <Star className="size-4 fill-gold text-gold" aria-hidden />
                      {reflection.rating}
                      <span className="sr-only"> out of 5</span>
                    </span>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Delete this reflection"
                    className="text-ink-mute hover:text-brick-700"
                    onClick={() => {
                      remove.reset();
                      setPendingDelete(reflection);
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>

              <h3 className="heading-3 mt-3">{reflection.title}</h3>
              <p className="mt-1.5 line-clamp-3 text-[0.9375rem] text-ink-soft">
                {reflection.summary}
              </p>

              <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                <p className="caption">
                  {tripTitles.get(reflection.tripId) ?? "A past trip"} ·{" "}
                  {format(new Date(reflection.createdAt), "d MMM yyyy")}
                </p>
                <Button variant="link" size="sm" onClick={() => setOpen(reflection)}>
                  Read
                </Button>
              </div>
            </article>
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(open)} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          title={open ? (tripTitles.get(open.tripId) ?? "Reflection") : "Reflection"}
          className="max-w-2xl"
        >
          {open && <ReflectionBody reflection={open} rating={open.rating} />}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(o) => !o && setPendingDelete(null)}
      >
        <DialogContent
          title="Delete this reflection?"
          description="Voyager will stop using it to learn how you travel. This can't be undone."
          className="max-w-md"
        >
          {remove.isError && (
            <Alert variant="danger" className="mb-4">
              {memoryErrorMessage(remove.error)}
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              loading={remove.isPending}
              onClick={() =>
                pendingDelete &&
                remove.mutate(pendingDelete._id, {
                  onSuccess: () => setPendingDelete(null),
                })
              }
            >
              Delete reflection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
