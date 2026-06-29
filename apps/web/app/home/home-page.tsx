"use client";

import Link from "next/link";

import {
  ArrowUpRight,
  CalendarDays,
  Camera,
  Cloud,
  Compass,
  MapPin,
  Plane,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";

import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import morocco from "@/assets/dest-morocco.jpg";
import santorini from "@/assets/dest-santorini.jpg";
import friends from "@/assets/memory-friends.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";
import paris from "@/assets/memory-paris.jpg";

export default function HomePage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Greeting */}
        <div className="flex flex-col gap-1">
          <div className="font-script text-2xl text-ink-soft">
            Good morning, Maya
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Lisbon in <span className="text-primary">12 days</span>.
          </h1>

          <p className="mt-2 max-w-2xl text-ink-soft">
            Your itinerary is ready. The weather looks kind, your favorite
            pastry shop is two blocks from your stay, and Voyager has lined up
            three quiet local moments.
          </p>
        </div>

        {/* Upcoming trip hero */}
        <Link
          href="/itinerary"
          className="group relative mt-8 grid overflow-hidden rounded-[2rem] bg-gradient-ocean shadow-lift md:grid-cols-[1.2fr_1fr]"
        >
          <div className="relative aspect-[16/10] md:aspect-auto">
            <img
              src={lisbon.src}
              alt="Lisbon street with yellow tram"
              width={1280}
              height={960}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/10 to-transparent" />

            <div className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
              <Plane className="h-3 w-3 -rotate-45" />
              Upcoming · in 12 days
            </div>
          </div>

          <div className="flex flex-col justify-between p-8 text-primary-foreground">
            <div>
              <div className="font-script text-2xl opacity-80">
                Twelve sun-warm days
              </div>

              <h2 className="mt-1 font-display text-3xl font-bold leading-tight sm:text-4xl">
                Lisbon, Sintra & the Atlantic coast
              </h2>

              <p className="mt-3 text-sm opacity-80">
                May 4 — May 15 · 2 travelers · Slow-paced, food-first
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { i: Sun, k: "23°", v: "sunny" },
                { i: Wallet, k: "€2,140", v: "of €2,800" },
                { i: MapPin, k: "14", v: "stops planned" },
              ].map(({ i: I, k, v }) => (
                <div
                  key={k}
                  className="rounded-2xl bg-white/10 p-3 backdrop-blur"
                >
                  <I className="h-4 w-4 opacity-80" />

                  <div className="mt-2 font-display text-xl font-bold">{k}</div>

                  <div className="text-xs opacity-75">{v}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
              Open itinerary
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
          </div>
        </Link>

        {/* Stats + Recommendations */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.4fr]">
          {/* Stats */}
          <div>
            <SectionHeading
              title="Your travel year"
              link="/travel-dna"
              linkLabel="See your DNA"
            />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <StatCard k="14" v="countries" tint="primary" />
              <StatCard k="47" v="cities" tint="sunset" />
              <StatCard k="312" v="memories saved" tint="gold" />
              <StatCard k="9.2k" v="km traveled" tint="nature" />
            </div>

            <div className="mt-6 rounded-3xl bg-paper p-6 shadow-card">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" />A quiet nudge from Voyager
              </div>

              <p className="mt-3 font-display text-lg leading-snug">
                You've loved coastal cities in spring. Want me to look at the
                <span className="text-primary">
                  {" "}
                  Amalfi Coast for late April
                </span>
                ?
              </p>

              <div className="mt-4 flex gap-2">
                <button className="rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background">
                  Yes, draft it
                </button>

                <button className="rounded-full bg-paper-deep px-4 py-2 text-xs font-semibold text-ink-soft">
                  Not now
                </button>
              </div>
            </div>
          </div>
          {/* Recommendations */}
          <div>
            <SectionHeading
              title="Made for you"
              link="/discover"
              linkLabel="More ideas"
            />

            <div className="mt-4 grid grid-cols-2 gap-4">
              <DestCard
                img={kyoto}
                place="Kyoto"
                sub="Cherry blossom season"
                tag="Calm"
              />

              <DestCard
                img={santorini}
                place="Santorini"
                sub="Slow island days"
                tag="Romantic"
              />

              <DestCard
                img={iceland}
                place="Iceland"
                sub="Aurora & hot springs"
                tag="Adventure"
              />

              <DestCard
                img={morocco}
                place="Marrakech"
                sub="Spice & color"
                tag="Vibrant"
              />
            </div>
          </div>
        </div>

        {/* Memories */}
        <div className="mt-14">
          <SectionHeading
            title="Recent memories"
            link="/memories"
            linkLabel="Open memory book"
          />

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <MemoryCard
              img={paris}
              place="Paris"
              date="March 12"
              caption="The croissant we still talk about."
            />

            <MemoryCard
              img={friends}
              place="Cape Town"
              date="Jan 28"
              caption="Sunset that felt like a promise."
            />

            <MemoryCard
              img={lisbon}
              place="Lisbon"
              date="Last May"
              caption="Tram 28, twice in one afternoon."
            />
          </div>
        </div>

        {/* Quick actions */}
        <div className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4">
          <QuickAction icon={Sparkles} label="Plan a new trip" to="/plan" />

          <QuickAction icon={Compass} label="Discover places" to="/discover" />

          <QuickAction icon={CalendarDays} label="Today on trip" to="/trip" />

          <QuickAction icon={Camera} label="Memory book" to="/memory-book" />
        </div>
      </div>
    </AppShell>
  );
}

function SectionHeading({
  title,
  link,
  linkLabel,
}: {
  title: string;
  link: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-end justify-between">
      <h3 className="font-display text-2xl font-bold tracking-tight">
        {title}
      </h3>

      <Link
        href={link}
        className="text-sm font-semibold text-primary hover:underline"
      >
        {linkLabel} →
      </Link>
    </div>
  );
}

function StatCard({
  k,
  v,
  tint,
}: {
  k: string;
  v: string;
  tint: "primary" | "sunset" | "gold" | "nature";
}) {
  const bg = {
    primary: "bg-primary/8 text-primary",
    sunset: "bg-sunset/10 text-sunset",
    gold: "bg-gold/20 text-gold-foreground",
    nature: "bg-nature/10 text-nature",
  }[tint];

  return (
    <div className="rounded-2xl bg-paper p-5 shadow-soft">
      <div
        className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${bg}`}
      >
        ✦
      </div>

      <div className="mt-3 font-display text-3xl font-extrabold">{k}</div>

      <div className="text-xs text-ink-soft">{v}</div>
    </div>
  );
}
function DestCard({
  img,
  place,
  sub,
  tag,
}: {
  img: { src: string };
  place: string;
  sub: string;
  tag: string;
}) {
  return (
    <Link
      href="/discover"
      className="group relative block aspect-[4/5] overflow-hidden rounded-3xl shadow-card"
    >
      <img
        src={img.src}
        alt={place}
        width={1024}
        height={1280}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

      <div className="absolute left-4 top-4 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink">
        {tag}
      </div>

      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <div className="font-display text-xl font-bold">{place}</div>

        <div className="text-xs opacity-85">{sub}</div>
      </div>
    </Link>
  );
}

function MemoryCard({
  img,
  place,
  date,
  caption,
}: {
  img: { src: string };
  place: string;
  date: string;
  caption: string;
}) {
  return (
    <Link
      href="/memories"
      className="group block overflow-hidden rounded-3xl bg-paper p-3 shadow-card"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
        <img
          src={img.src}
          alt={place}
          width={1280}
          height={960}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      <div className="flex items-start justify-between px-1 pt-3">
        <div>
          <div className="font-display text-base font-bold">{place}</div>

          <div className="font-script text-lg leading-tight text-ink-soft">
            "{caption}"
          </div>
        </div>

        <div className="text-xs text-ink-soft">{date}</div>
      </div>
    </Link>
  );
}

function QuickAction({
  icon: Icon,
  label,
  to,
}: {
  icon: typeof Cloud;
  label: string;
  to: string;
}) {
  return (
    <Link
      href={to}
      className="flex items-center gap-3 rounded-2xl bg-paper p-4 shadow-soft transition-all hover:shadow-card"
    >
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/8 text-primary">
        <Icon className="h-4 w-4" />
      </span>

      <span className="text-sm font-semibold">{label}</span>
    </Link>
  );
}
