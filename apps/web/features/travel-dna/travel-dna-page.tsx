"use client";

import { format } from "date-fns";
import { Dna, Sparkles } from "lucide-react";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/constants/routes";
import { memoryErrorMessage } from "@/features/memories/lib/memories";
import {
  useProposeTravelDNA,
  useSaveTravelDNA,
  useTravelDNA,
} from "@/queries/travel-dna";

import { TraitList } from "./components/TraitList";
import { CATEGORY_META, changeFor, droppedTraits } from "./lib/dna";

export default function TravelDNAPage() {
  const dna = useTravelDNA();
  const propose = useProposeTravelDNA();
  const save = useSaveTravelDNA();

  const current = dna.data?.traits;
  const proposal = propose.data;

  const startLabel = dna.data ? "Update from my history" : "Discover my Travel DNA";

  const body = (() => {
    if (dna.isLoading) {
      return (
        <div aria-busy className="space-y-4">
          <span className="sr-only" role="status">
            Loading your Travel DNA
          </span>
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      );
    }

    if (dna.isError) {
      return (
        <ErrorState
          title="We couldn't load your Travel DNA"
          onRetry={() => void dna.refetch()}
        />
      );
    }

    if (propose.isPending) {
      return (
        <div
          role="status"
          className="bg-gradient-dawn mx-auto max-w-xl rounded-3xl border border-line p-10 text-center"
        >
          <Spinner className="mx-auto size-7 text-sunset-600" />
          <h2 className="heading-3 mt-4">Voyager is reading your history</h2>
          <p className="mt-1 text-ink-soft">
            It looks at your memories and reflections. This can take a moment.
          </p>
        </div>
      );
    }

    if (proposal) {
      const dropped = droppedTraits(proposal.traits, current);

      if (proposal.traits.length === 0) {
        return (
          <div className="mx-auto max-w-xl space-y-5">
            <Alert variant="info" title="Not enough to go on yet">
              Voyager couldn&rsquo;t find clear patterns. Add a few memories, or
              reflect on a trip, then try again.
            </Alert>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href={ROUTES.MEMORIES}>Add memories</Link>
              </Button>
              <Button variant="outline" onClick={() => propose.reset()}>
                Back
              </Button>
            </div>
          </div>
        );
      }

      return (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="space-y-6">
            <Alert variant="info" title="A new Travel DNA for you to review">
              Not saved yet. Each score comes with the reason Voyager gave.
            </Alert>

            <TraitList
              traits={proposal.traits}
              highlightTop
              changeOf={(trait) => changeFor(trait, current)}
            />
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
              <h2 className="heading-3">Save this?</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Saving replaces your current Travel DNA with this one.
              </p>

              {dropped.length > 0 && (
                <p className="mt-3 rounded-xl bg-paper-deep p-3 text-sm text-ink-soft">
                  No longer included:{" "}
                  {dropped
                    .map((t) => `${CATEGORY_META[t.category].label} (${t.score})`)
                    .join(", ")}
                </p>
              )}

              {save.isError && (
                <Alert variant="danger" className="mt-3">
                  {memoryErrorMessage(save.error)}
                </Alert>
              )}

              <Button
                size="lg"
                className="mt-4 w-full"
                loading={save.isPending}
                onClick={() =>
                  save.mutate(
                    proposal.traits.map(({ category, score }) => ({
                      category,
                      score,
                    })),
                    { onSuccess: () => propose.reset() },
                  )
                }
              >
                Save my Travel DNA
              </Button>
              <Button
                variant="ghost"
                className="mt-2 w-full"
                disabled={save.isPending}
                onClick={() => propose.reset()}
              >
                Discard
              </Button>
            </div>
          </aside>
        </div>
      );
    }

    if (!dna.data) {
      return (
        <EmptyState
          icon={<Dna />}
          title="Your Travel DNA isn't ready yet"
          description="Voyager works it out from your memories and trip reflections. The more you share, the more it feels like you."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.MEMORIES}>Add a memory</Link>
            </Button>
          }
        />
      );
    }

    return (
      <section className="max-w-2xl space-y-8">
        <TraitList traits={dna.data.traits} highlightTop />

        <p className="caption">
          Version {dna.data.version} · updated{" "}
          {format(new Date(dna.data.lastCalculatedAt), "d MMM yyyy")}
        </p>
      </section>
    );
  })();

  const busy = propose.isPending;
  const showAction = !dna.isLoading && !dna.isError && !proposal && !busy;

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl space-y-10 px-6 py-8 md:py-12 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="eyebrow text-sunset-700">Travel DNA</p>
            <h1 className="heading-display">How you travel</h1>
            <p className="lead">
              A portrait of your travel taste, learned from your memories and
              reflections. You review every change before it&rsquo;s saved.
            </p>
          </div>

          {showAction && (
            <Button
              size="lg"
              variant="accent"
              onClick={() => {
                save.reset();
                propose.mutate();
              }}
            >
              <Sparkles /> {startLabel}
            </Button>
          )}
        </header>

        {propose.isError && !busy && (
          <Alert variant="danger">{memoryErrorMessage(propose.error)}</Alert>
        )}

        {body}
      </div>
    </AppShell>
  );
}
