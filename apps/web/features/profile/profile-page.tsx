"use client";

import { format, parseISO } from "date-fns";
import {
  ArrowRight,
  BookHeart,
  CalendarDays,
  Check,
  Dna,
  Home,
  Luggage,
  MapPin,
  Pencil,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AppShell } from "@/components/app-shell";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { requestErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { useProfile } from "@/queries/profile";

import { EditProfileDialog } from "./components/EditProfileDialog";
import type { Milestone, Profile } from "./types";

/** "Paksh Gupta" -> "PG"; falls back to the email's first letter. */
function initials(profile: Profile) {
  const source = profile.preferredName?.trim() || profile.email;
  const words = source.split(/[\s@._-]+/).filter(Boolean);

  return (
    words.length > 1 && profile.preferredName
      ? `${words[0]![0]}${words[1]![0]}`
      : source[0]!
  ).toUpperCase();
}

function Identity({
  profile,
  onEdit,
}: {
  profile: Profile;
  onEdit: () => void;
}) {
  const facts = [
    {
      Icon: CalendarDays,
      text: `Member since ${format(parseISO(profile.memberSince), "MMMM yyyy")}`,
    },
    profile.homeCity && { Icon: Home, text: `Home: ${profile.homeCity}` },
    profile.currency && { Icon: Wallet, text: `Plans in ${profile.currency}` },
  ].filter((f): f is { Icon: typeof Home; text: string } => Boolean(f));

  return (
    <header className="flex flex-col gap-6 rounded-3xl border border-line bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
      <div
        aria-hidden
        className="flex size-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ocean-600 to-lagoon-600 font-display text-3xl font-semibold text-white shadow-card sm:size-24"
      >
        {initials(profile)}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <h1 className="heading-1 break-words">
          {profile.preferredName ?? "Your profile"}
        </h1>
        <p className="text-ink-soft">{profile.email}</p>
        {profile.bio && <p className="max-w-xl">{profile.bio}</p>}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
          {facts.map(({ Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-1.5">
              <Icon className="size-4" aria-hidden /> {text}
            </li>
          ))}
        </ul>
        {!profile.preferredName && (
          <p className="text-sm text-ink-soft">
            Add your name and home city so Voyager can greet you and pre-fill
            your plans.
          </p>
        )}
      </div>

      <Button variant="outline" onClick={onEdit} className="self-start">
        <Pencil /> Edit profile
      </Button>
    </header>
  );
}

function Stats({ stats }: { stats: Profile["stats"] }) {
  const tiles = [
    {
      value: stats.trips,
      label: stats.trips === 1 ? "Trip planned" : "Trips planned",
      detail: stats.upcomingTrips ? `${stats.upcomingTrips} coming up` : null,
    },
    {
      value: stats.daysPlanned,
      label: stats.daysPlanned === 1 ? "Day planned" : "Days planned",
      detail: null,
    },
    {
      value: stats.places,
      label: stats.places === 1 ? "Destination" : "Destinations",
      detail: null,
    },
    {
      value: stats.memories,
      label: stats.memories === 1 ? "Memory kept" : "Memories kept",
      detail: stats.reflections
        ? `${stats.reflections} ${stats.reflections === 1 ? "reflection" : "reflections"}`
        : null,
    },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((tile) => (
        <li
          key={tile.label}
          className="rounded-2xl border border-line bg-card p-5 shadow-soft"
        >
          <p className="font-display text-4xl font-semibold tabular-nums">
            {tile.value.toLocaleString()}
          </p>
          <p className="mt-1 text-sm font-semibold">{tile.label}</p>
          {tile.detail && <p className="caption mt-0.5">{tile.detail}</p>}
        </li>
      ))}
    </ul>
  );
}

function Milestones({ milestones }: { milestones: Milestone[] }) {
  const earned = milestones.filter((m) => m.earned).length;

  return (
    <section aria-labelledby="milestones-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="milestones-heading" className="heading-2">
          Milestones
        </h2>
        <p className="text-sm text-ink-soft">
          {earned} of {milestones.length} earned
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {milestones.map((m) => {
          const pct = (m.progress.current / m.progress.target) * 100;

          return (
            <li
              key={m.id}
              className={cn(
                "rounded-2xl border p-4 shadow-soft",
                m.earned
                  ? "border-gold-300 bg-gold-100/50"
                  : "border-line bg-card",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    m.earned
                      ? "bg-gold text-gold-foreground"
                      : "bg-paper-deep text-ink-mute",
                  )}
                >
                  {m.earned ? (
                    <Check className="size-5" />
                  ) : (
                    <span className="size-2 rounded-full bg-current" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {m.title}
                    <span className="sr-only">
                      {m.earned ? ", earned" : ", not earned yet"}
                    </span>
                  </p>
                  <p className="text-sm text-ink-soft">{m.description}</p>
                  {!m.earned && m.progress.target > 1 && (
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        aria-hidden
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-deep"
                      >
                        <span
                          className="block h-full rounded-full bg-ocean-500"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="caption tabular-nums">
                        {m.progress.current}/{m.progress.target}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Places({ places }: { places: Profile["places"] }) {
  return (
    <section aria-labelledby="places-heading" className="space-y-4">
      <h2 id="places-heading" className="heading-2">
        Where you&rsquo;ve planned to go
      </h2>
      {places.length ? (
        <ul className="flex flex-wrap gap-2">
          {places.map((place) => (
            <li
              key={place.name}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium shadow-soft"
            >
              <MapPin className="size-4 text-sunset-600" aria-hidden />
              {place.name}
              {place.trips > 1 && (
                <span className="text-ink-soft">· {place.trips} trips</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-6">
          <p className="text-ink-soft">
            Places from your saved trips will appear here.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href={ROUTES.PLANNER}>
              <Luggage /> Plan your first trip
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

function NextSteps({ stats }: { stats: Profile["stats"] }) {
  const links = [
    {
      href: ROUTES.TRAVEL_DNA,
      Icon: Dna,
      title: stats.hasTravelDna
        ? "Your Travel DNA"
        : "Discover your Travel DNA",
      text: stats.hasTravelDna
        ? "See how Voyager understands the way you travel."
        : "Let Voyager learn your travel style from your memories.",
    },
    {
      href: ROUTES.MEMORIES,
      Icon: BookHeart,
      title: "Your memories",
      text: stats.memories
        ? "Revisit the moments you've kept."
        : "Keep a moment, a feeling or a habit from your travels.",
    },
  ];

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {links.map(({ href, Icon, title, text }) => (
        <li key={href}>
          <Link
            href={href}
            className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-card p-5 shadow-soft outline-none transition-shadow hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-lagoon-50 text-lagoon-700">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-ink-soft">{text}</span>
            </span>
            <ArrowRight
              className="size-4 text-ink-mute transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ProfilePage() {
  const profile = useProfile();
  const [editing, setEditing] = useState(false);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl space-y-10 px-6 py-8 md:py-12 lg:px-10">
        {profile.isPending ? (
          <div className="space-y-6">
            <Skeleton className="h-44 rounded-3xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        ) : profile.isError ? (
          <ErrorState
            title="We couldn't load your profile"
            description={requestErrorMessage(profile.error)}
            onRetry={() => void profile.refetch()}
          />
        ) : (
          <>
            <Identity profile={profile.data} onEdit={() => setEditing(true)} />
            <Stats stats={profile.data.stats} />
            <Milestones milestones={profile.data.milestones} />
            <Places places={profile.data.places} />
            <NextSteps stats={profile.data.stats} />
            {editing && (
              <EditProfileDialog
                profile={profile.data}
                open={editing}
                onOpenChange={setEditing}
              />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
