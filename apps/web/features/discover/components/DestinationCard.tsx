import { ArrowRight, CalendarDays, Clock, Wallet } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { VenuePhoto } from "@/features/planner/components/VenuePhoto";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import type { DestinationIdea } from "../types";

const planHref = (idea: DestinationIdea) =>
  `${ROUTES.PLANNER}?destination=${encodeURIComponent(`${idea.name}, ${idea.country}`)}`;

function Facts({
  idea,
  currency,
  className,
}: {
  idea: DestinationIdea;
  currency: string;
  className?: string;
}) {
  const facts = [
    { Icon: CalendarDays, label: "Best time", text: idea.bestMonths },
    { Icon: Clock, label: "Ideal length", text: `${idea.idealDays} days` },
    idea.dailyBudget && {
      Icon: Wallet,
      label: "Rough daily spend",
      text: `~${formatMoney(idea.dailyBudget, currency)} a day`,
    },
  ].filter(
    (fact): fact is { Icon: typeof Clock; label: string; text: string } =>
      Boolean(fact),
  );

  return (
    <dl className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-sm", className)}>
      {facts.map(({ Icon, label, text }) => (
        <div key={label} className="inline-flex items-center gap-1.5">
          <dt>
            <Icon className="size-4 text-ink-mute" aria-hidden />
            <span className="sr-only">{label}</span>
          </dt>
          <dd className="font-medium">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs font-medium text-ink-soft"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}

/** The top idea, given room: a large photo with the reasoning beside it. */
export function FeaturedDestination({
  idea,
  currency,
  personalized,
}: {
  idea: DestinationIdea;
  currency: string;
  personalized: boolean;
}) {
  return (
    <article className="grid overflow-hidden rounded-3xl border border-line bg-card shadow-card lg:grid-cols-[1.15fr_1fr]">
      <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[26rem]">
        <VenuePhoto
          src={idea.photoUrl}
          kind="place"
          className="absolute inset-0 size-full"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-ocean-900/80 via-ocean-900/10 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
          <p className="eyebrow text-sunset-200">
            {personalized ? "Top pick for you" : "Top pick right now"}
          </p>
          <h2 className="heading-display mt-1 text-white">{idea.name}</h2>
          <p className="text-lg text-white/85">{idea.country}</p>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6 sm:p-8">
        <p className="font-display text-2xl font-medium leading-snug">
          {idea.headline}
        </p>
        <div>
          <h3 className="eyebrow text-lagoon-700">Why this place</h3>
          <p className="mt-1.5 leading-relaxed text-ink-soft">{idea.why}</p>
        </div>
        <Facts idea={idea} currency={currency} />
        <Tags tags={idea.tags} />
        <div className="mt-auto pt-2">
          <Button asChild size="lg" variant="accent">
            <Link href={planHref(idea)}>
              Plan a trip to {idea.name} <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

export function DestinationCard({
  idea,
  currency,
}: {
  idea: DestinationIdea;
  currency: string;
}) {
  return (
    <li>
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-soft transition-[box-shadow,transform] duration-200 hover:shadow-card motion-safe:hover:-translate-y-0.5">
        <div className="relative aspect-[4/3] overflow-hidden">
          <VenuePhoto
            src={idea.photoUrl}
            kind="place"
            className="size-full transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-ocean-900/75 via-transparent to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-4 text-white">
            <h3 className="font-display text-2xl font-semibold leading-tight">
              {idea.name}
            </h3>
            <p className="text-sm text-white/85">{idea.country}</p>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
          <p className="font-display text-lg font-medium leading-snug">
            {idea.headline}
          </p>
          <p className="text-[0.9375rem] leading-relaxed text-ink-soft">
            {idea.why}
          </p>
          <Facts idea={idea} currency={currency} />
          <Tags tags={idea.tags} />
          <div className="mt-auto pt-2">
            <Button asChild variant="outline" className="w-full">
              <Link href={planHref(idea)}>
                Plan this trip <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </article>
    </li>
  );
}
