import { formatDistanceToNow } from "date-fns";
import { BookHeart } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import type { VariantProps } from "class-variance-authority";

import type { MemorySummary, MemoryType } from "../types";
import { SectionHeading } from "./SectionHeading";

const MAX_MEMORIES = 3;

/** Friendly names for the AI-memory taxonomy. */
const TYPE_LABEL: Record<
  MemoryType,
  { label: string; variant: VariantProps<typeof badgeVariants>["variant"] }
> = {
  episodic: { label: "Moment", variant: "info" },
  emotional: { label: "Feeling", variant: "accent" },
  semantic: { label: "Preference", variant: "fresh" },
  procedural: { label: "Habit", variant: "secondary" },
};

function MemoryCard({ memory }: { memory: MemorySummary }) {
  const type = TYPE_LABEL[memory.type];

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <Badge variant={type.variant}>{type.label}</Badge>

        <time dateTime={memory.createdAt} className="caption">
          {formatDistanceToNow(new Date(memory.createdAt), {
            addSuffix: true,
          })}
        </time>
      </div>

      <p className="mt-4 line-clamp-4 text-[0.9375rem] leading-relaxed text-foreground">
        {memory.observation}
      </p>

      {memory.tags.length > 0 && (
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
          {memory.tags.slice(0, 3).map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs font-medium text-ink-soft"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

interface MemoriesSectionProps {
  memories?: MemorySummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function MemoriesSection({
  memories,
  isLoading,
  isError,
  onRetry,
}: MemoriesSectionProps) {
  const recent = memories?.slice(0, MAX_MEMORIES) ?? [];

  return (
    <section className="space-y-6">
      <SectionHeading
        badge="Memories"
        title="Moments worth keeping"
        action={{ label: "All memories", href: ROUTES.MEMORIES }}
      />

      {isLoading ? (
        <div
          aria-busy
          className="grid gap-4 md:grid-cols-3"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          className="py-10"
          title="We couldn't load your memories"
          onRetry={onRetry}
        />
      ) : recent.length === 0 ? (
        <EmptyState
          className="py-12"
          icon={<BookHeart />}
          title="Your travel memories will gather here"
          description="Save a moment on a trip, or let Voyager remember what you loved, and it will show up here."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.MEMORIES}>Open memories</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-3">
          {recent.map((memory) => (
            <li key={memory._id}>
              <MemoryCard memory={memory} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
