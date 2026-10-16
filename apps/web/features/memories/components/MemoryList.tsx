"use client";

import { formatDistanceToNow } from "date-fns";
import { BookHeart, MapPin, Trash2 } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useDeleteMemory } from "@/queries/memory";

import { MEMORY_KINDS, kindOf, memoryErrorMessage } from "../lib/memories";
import type { TripSummary } from "@/features/home/types";

import type { Memory, MemoryType } from "../types";

function MemoryCard({
  memory,
  trip,
  onDelete,
}: {
  memory: Memory;
  trip?: TripSummary;
  onDelete: () => void;
}) {
  const kind = kindOf(memory.type);
  const place = trip?.destination?.trim();

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <Badge variant={kind.variant}>{kind.label}</Badge>

        <div className="flex items-center gap-1">
          <time dateTime={memory.createdAt} className="caption">
            {formatDistanceToNow(new Date(memory.createdAt), {
              addSuffix: true,
            })}
          </time>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Delete this memory"
            onClick={onDelete}
            className="text-ink-mute hover:text-brick-700"
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      <p className="mt-4 whitespace-pre-line text-[0.9375rem] leading-relaxed text-foreground">
        {memory.observation}
      </p>

      {(trip || memory.tags.length > 0) && (
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          {trip && (
            <span className="rounded-full bg-ocean-50 px-2.5 py-0.5 text-xs font-semibold text-ocean-800">
              {trip.title}
            </span>
          )}
          {place && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ocean-50 px-2.5 py-0.5 text-xs font-medium text-ocean-800">
              <MapPin className="size-3 shrink-0" aria-hidden />
              {place}
            </span>
          )}
          {memory.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs font-medium text-ink-soft"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}

interface MemoryListProps {
  memories?: Memory[];
  trips: Map<string, TripSummary>;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onAdd: () => void;
}

export function MemoryList({
  memories,
  trips,
  isLoading,
  isError,
  onRetry,
  onAdd,
}: MemoryListProps) {
  const [filter, setFilter] = useState<MemoryType | "all">("all");
  const [pendingDelete, setPendingDelete] = useState<Memory | null>(null);
  const remove = useDeleteMemory();

  if (isLoading) {
    return (
      <div aria-busy className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="We couldn't load your memories"
        onRetry={onRetry}
        className="py-10"
      />
    );
  }

  const all = memories ?? [];

  if (all.length === 0) {
    return (
      <EmptyState
        icon={<BookHeart />}
        title="Your memories will gather here"
        description="Write down a moment, a feeling or a travel habit. Voyager learns from them to plan trips that feel like yours."
        action={<Button onClick={onAdd}>Add your first memory</Button>}
      />
    );
  }

  const shown = filter === "all" ? all : all.filter((m) => m.type === filter);
  const countOf = (type: MemoryType) =>
    all.filter((m) => m.type === type).length;

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Filter memories"
        className="flex flex-wrap gap-2"
      >
        {[
          { value: "all" as const, label: "All", count: all.length },
          ...MEMORY_KINDS.filter((k) => countOf(k.type) > 0).map((k) => ({
            value: k.type,
            label: k.plural,
            count: countOf(k.type),
          })),
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
            className={cn(
              "h-9 rounded-full border px-4 text-sm font-semibold outline-none transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              filter === option.value
                ? "border-ocean-700 bg-ocean-700 text-white"
                : "border-line-strong bg-card text-foreground hover:bg-paper-deep",
            )}
          >
            {option.label}{" "}
            <span className="opacity-70">{option.count}</span>
          </button>
        ))}
      </div>

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((memory) => (
          <li key={memory._id}>
            <MemoryCard
              memory={memory}
              trip={memory.tripId ? trips.get(memory.tripId) : undefined}
              onDelete={() => {
                remove.reset();
                setPendingDelete(memory);
              }}
            />
          </li>
        ))}
      </ul>

      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <DialogContent
          title="Delete this memory?"
          description="Voyager will stop using it to personalise your plans. This can't be undone."
          className="max-w-md"
        >
          {remove.isError && (
            <Alert variant="danger" className="mb-4">
              {memoryErrorMessage(remove.error)}
            </Alert>
          )}

          {pendingDelete && (
            <p className="mb-6 line-clamp-3 rounded-xl bg-paper-deep p-3 text-sm text-ink-soft">
              {pendingDelete.observation}
            </p>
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
              Delete memory
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
