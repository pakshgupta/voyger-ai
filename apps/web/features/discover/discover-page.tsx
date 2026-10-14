"use client";

import { RefreshCw } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requestErrorMessage } from "@/lib/errors";
import { useDiscover, useRefreshDiscover } from "@/queries/discover";
import { useProfile } from "@/queries/profile";

import { BasisNote } from "./components/BasisNote";
import {
  DestinationCard,
  FeaturedDestination,
} from "./components/DestinationCard";

/** First ideas are written for the traveler, so loading says what's happening. */
function Finding() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <p className="text-ink-soft">
        Voyager is looking at what it knows about you and picking places. This
        takes a few seconds the first time.
      </p>
      <Skeleton className="h-[26rem] rounded-3xl" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-96 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  const profile = useProfile();
  // Prices follow the traveler's chosen currency once the profile is known.
  const currency = profile.isPending
    ? undefined
    : (profile.data?.currency ?? "USD");

  const discover = useDiscover(currency);
  const refresh = useRefreshDiscover(currency);
  const result = discover.data;
  const [featured, ...rest] = result?.destinations ?? [];

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl space-y-8 px-6 py-8 md:py-12 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <p className="eyebrow text-sunset-700">Discover</p>
            <h1 className="heading-display">Where to next?</h1>
            <p className="lead">
              Ideas for your next trip, with the reasoning behind each one.
            </p>
          </div>
          {result && (
            <Button
              variant="outline"
              onClick={() => refresh.mutate()}
              loading={refresh.isPending}
            >
              <RefreshCw /> New ideas
            </Button>
          )}
        </header>

        {refresh.isError && (
          <Alert variant="warning" title="We couldn't get new ideas">
            {requestErrorMessage(refresh.error)} Your current ideas are below.
          </Alert>
        )}

        {discover.isError ? (
          <ErrorState
            title="Discover isn't available right now"
            description={requestErrorMessage(discover.error)}
            onRetry={() => void discover.refetch()}
          />
        ) : !result || !featured ? (
          <Finding />
        ) : (
          <>
            <BasisNote result={result} />

            <FeaturedDestination
              idea={featured}
              currency={result.currency}
              personalized={result.personalized}
            />

            {rest.length > 0 && (
              <section aria-labelledby="more-heading" className="space-y-4">
                <h2 id="more-heading" className="heading-2">
                  More places to consider
                </h2>
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((idea) => (
                    <DestinationCard
                      key={idea.id}
                      idea={idea}
                      currency={result.currency}
                    />
                  ))}
                </ul>
              </section>
            )}

            <p className="caption">
              Suggestions from Voyager&rsquo;s AI. Budgets and seasons are rough
              guides, so check details before you book anything.
            </p>
          </>
        )}
      </div>
    </AppShell>
  );
}
