"use client";

import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  BookHeart,
  Bus,
  Clock,
  LifeBuoy,
  MapPin,
  Phone,
  Plane,
  TrainFront,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { Logo } from "@/components/brand/Logo";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { requestErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

import { useTripPreview } from "./api";
import type { PreviewParams, PreviewWay, TripPreview } from "./types";

/**
 * A first look at a trip, before signing up. It answers the two worries
 * people have first (can I get there, can I afford it) with real hubs and
 * real fare tables, then shows what Voyager, the companion, does with the
 * trip from here. It is a doorway into planning, not a calculator: no grand
 * total, no itemised costs, one clear next step.
 */

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const WAY_ICON: Record<PreviewWay["mode"], LucideIcon> = {
  train: TrainFront,
  road: Bus,
  flight: Plane,
  local: MapPin,
};

function readParams(q: URLSearchParams): PreviewParams | null {
  const to = q.get("destination")?.trim().slice(0, 80);
  const from = q.get("origin")?.trim().slice(0, 80);
  const days = Number(q.get("days"));
  const travelers = Number(q.get("travelers") ?? 2);
  const budget = Number(q.get("budget"));
  if (!to || to.length < 2 || !from || from.length < 2) return null;
  if (!Number.isInteger(days) || days < 1 || days > 14) return null;

  return {
    to,
    from,
    days,
    travelers: Number.isInteger(travelers) && travelers >= 1 && travelers <= 20 ? travelers : 2,
    budget: Number.isInteger(budget) && budget > 0 ? budget : null,
  };
}

export default function PreviewPage() {
  const search = useSearchParams();
  const params = useMemo(() => readParams(search), [search]);
  const preview = useTripPreview(params);

  // The planner opens with the same answers after signing up (or in).
  const planPath = `/plan?${search.toString()}`;
  const signup = `/signup?next=${encodeURIComponent(planPath)}`;
  const login = `/login?next=${encodeURIComponent(planPath)}`;

  return (
    <div className="min-h-dvh bg-paper pb-28 text-foreground">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo href="/" />
          <Link
            href={login}
            className="text-sm font-medium text-ink-soft hover:text-foreground"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:px-6 sm:py-10">
        <Link
          href="/#start"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Change details
        </Link>

        {!params ? (
          <Problem message="Tell us where you're going, where from, and for how many days." />
        ) : preview.isLoading ? (
          <div className="space-y-4" aria-busy>
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        ) : preview.isError || !preview.data ? (
          <Problem
            message={
              (preview.error as { response?: { status?: number } })?.response?.status === 404
                ? `We couldn't find "${params.to}". Try a nearby town or city.`
                : requestErrorMessage(preview.error)
            }
          />
        ) : (
          <FirstLook trip={preview.data} />
        )}
      </main>

      {params && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 backdrop-blur">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <p className="hidden text-sm text-ink-soft sm:block">
              Real stays, day-by-day plans, and help on the trip.
            </p>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Button asChild className="flex-1 sm:flex-none">
                <Link href={signup}>
                  Plan this trip with Voyager <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Problem({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-6 shadow-card">
      <p className="font-semibold">{message}</p>
      <Button asChild variant="outline" size="sm" className="mt-4">
        <Link href="/#start">Change details</Link>
      </Button>
    </div>
  );
}

function FirstLook({ trip }: { trip: TripPreview }) {
  return (
    <>
      <section>
        <p className="eyebrow text-ocean-700">A first look</p>
        <h1 className="heading-display mt-1">
          {trip.from} → {trip.to}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          {plural(trip.days, "day")} · {plural(trip.travelers, "traveller")}
          {trip.straightKm !== null && ` · about ${trip.straightKm} km as the crow flies`}
        </p>
      </section>

      {/* Getting there: the first worry, answered with real hubs. */}
      <section className="rounded-2xl border border-line bg-card shadow-card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="heading-3">Getting there</h2>
          <p className="mt-1 text-sm text-ink-soft">{trip.arrival}</p>
        </div>
        <ul className="divide-y divide-line">
          {trip.ways.map((way) => {
            const Icon = WAY_ICON[way.mode];
            return (
              <li key={way.mode} className="flex gap-3 px-5 py-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ocean-50 text-ocean-700">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{way.title}</p>
                  <p className="text-sm text-ink-soft">{way.detail}</p>
                  {way.fare && (
                    <p className="mt-1 text-xs text-ink-mute">
                      Each person, one way. Based on {way.fare.basis}.
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  {way.fare && (
                    <p className="text-sm font-semibold tabular-nums">
                      {rupees(way.fare.low)}–{rupees(way.fare.high)}
                    </p>
                  )}
                  {way.hours && (
                    <p className="flex items-center justify-end gap-1 text-xs text-ink-mute">
                      <Clock className="size-3" aria-hidden /> ~{way.hours} h
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* The budget: a read, not a bill. */}
      {(trip.budget || trip.budgetNote) && (
        <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="heading-3">
              {trip.budget ? `Your ${rupees(trip.budget.amount)}` : "Your budget"}
            </h2>
            {trip.budget && <Verdict verdict={trip.budget.verdict} />}
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {trip.budget?.note ?? trip.budgetNote}
          </p>
          <p className="mt-3 text-xs text-ink-mute">
            A rough read from travel costs and the least a day costs. When you
            plan, Voyager checks real stays for your dates and keeps the whole
            trip under your budget.
          </p>
        </section>
      )}

      {/* What the companion does from here, about this trip. */}
      <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
        <h2 className="heading-3">What Voyager does with this trip</h2>
        <ol className="mt-4 space-y-4">
          <Step
            Icon={BedDouble}
            when="Before"
            title={`Finds real stays in ${trip.to} that fit${trip.budget ? ` ${rupees(trip.budget.amount)}` : " your budget"}`}
            body={`You pick how to get there and where to stay. Then it plans ${plural(trip.days, "day")} around the weather, and you approve every one.`}
          />
          <Step
            Icon={Clock}
            when="On the trip"
            title="Keeps each day in step"
            body="A Today view on your phone. Running late? Loose plans move, the ones you pinned stay put."
          />
          {trip.travelers > 1 && (
            <Step
              Icon={Users}
              when="Together"
              title={
                trip.travelers === 2
                  ? "Shares the trip with whoever's coming along"
                  : `Shares the trip with the ${trip.travelers - 1} others coming`
              }
              body="One invite link. Split costs and settle up over UPI, and vote on plans."
            />
          )}
          <Step
            Icon={LifeBuoy}
            when="If you need help"
            title={`${trip.emergency.number}: ${trip.emergency.label.toLowerCase()}${trip.emergency.country ? ` in ${trip.emergency.country}` : ""}`}
            body="Hospitals and police near your stay, and a link family can follow."
            icon={<Phone className="size-4" aria-hidden />}
          />
          <Step
            Icon={BookHeart}
            when="Afterwards"
            title="Turns your photos into a journey"
            body="A journal for the trip, and a map that replays it stop by stop."
          />
        </ol>
      </section>
    </>
  );
}

function Verdict({ verdict }: { verdict: "short" | "tight" | "workable" }) {
  const style = {
    workable: { text: "Looks workable", cls: "bg-lagoon-50 text-lagoon-700" },
    tight: { text: "Tight but doable", cls: "bg-gold-100 text-gold-foreground" },
    short: { text: "Probably too little", cls: "bg-sunset-50 text-sunset-700" },
  }[verdict];

  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", style.cls)}>
      {style.text}
    </span>
  );
}

function Step({
  Icon,
  when,
  title,
  body,
  icon,
}: {
  Icon: LucideIcon;
  when: string;
  title: string;
  body: string;
  icon?: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper-deep text-ink-soft">
        {icon ?? <Icon className="size-4" aria-hidden />}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-mute">{when}</p>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-ink-soft">{body}</p>
      </div>
    </li>
  );
}
