"use client";

import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import journal from "@/assets/journal-flatlay.jpg";
import friends from "@/assets/memory-friends.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";
import paris from "@/assets/memory-paris.jpg";
import { AppShell } from "@/components/app-shell";
import { Camera, Heart, MapPin, Plane, Sparkles } from "lucide-react";
import Image, { type StaticImageData } from "next/image";

export default function MemoryBookPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Cover */}
        <div className="relative overflow-hidden rounded-[2rem] bg-paper shadow-lift">
          <div className="grid md:grid-cols-2">
            <div className="relative">
              <Image
                src={journal}
                alt="Open travel journal"
                width={1600}
                height={1024}
                className="h-full max-h-[28rem] w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                Memory book · vol. 4
              </div>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Twelve sun-warm days in Lisbon.
              </h1>
              <p className="mt-3 max-w-md text-ink-soft">
                Told by Voyager from your photos, notes, and the small things
                you said out loud.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <button className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background">
                  Read the story
                </button>
                <button className="rounded-full bg-paper-deep px-5 py-2.5 text-sm font-semibold text-ink-soft">
                  Print as a book
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Scrapbook grid */}
        <div className="mt-12 grid grid-cols-12 gap-4">
          <Postcard
            className="col-span-12 md:col-span-7"
            img={lisbon}
            caption="Tram 28, the long way home"
            rotate="-2deg"
          />
          <Postcard
            className="col-span-6 md:col-span-5"
            img={paris}
            caption="A second pastry"
            rotate="3deg"
          />

          {/* AI Story */}
          <div className="col-span-12 md:col-span-7 rounded-3xl bg-gradient-dawn p-8 shadow-card">
            <div className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary shadow-soft">
              <Sparkles className="h-3.5 w-3.5" /> Story by Voyager
            </div>
            <p className="mt-4 font-display text-2xl font-semibold leading-snug">
              "Lisbon began with a window seat and a slow descent over orange
              roofs. By the second day you knew which café opened first. By the
              fifth, the city knew you back."
            </p>
            <p className="mt-4 font-script text-xl text-ink-soft">
              — from your trip, May 4–15
            </p>
          </div>

          <Postcard
            className="col-span-6 md:col-span-5"
            img={friends}
            caption="Lion's Head, late"
            rotate="-3deg"
          />

          {/* Stats card */}
          <div className="col-span-12 grid grid-cols-2 gap-4 rounded-3xl bg-paper p-6 shadow-soft md:col-span-7 md:grid-cols-4">
            {[
              { k: "127", v: "photos", i: Camera },
              { k: "14", v: "places", i: MapPin },
              { k: "9", v: "favorites", i: Heart },
              { k: "1,940", v: "km traveled", i: Plane },
            ].map(({ k, v, i: I }) => (
              <div key={v}>
                <I className="h-4 w-4 text-primary" />
                <div className="mt-2 font-display text-2xl font-extrabold">
                  {k}
                </div>
                <div className="text-xs text-ink-soft">{v}</div>
              </div>
            ))}
          </div>

          <Postcard
            className="col-span-12 md:col-span-5"
            img={kyoto}
            caption="Petals on every step"
            rotate="2deg"
          />
          <Postcard
            className="col-span-6 md:col-span-4"
            img={iceland}
            caption="The aurora, finally"
            rotate="-2deg"
          />

          {/* Handwritten note */}
          <div
            className="col-span-6 rounded-3xl bg-gold/20 p-6 shadow-postcard md:col-span-4"
            style={{ transform: "rotate(1deg)" }}
          >
            <div className="font-script text-2xl leading-snug">
              Note to self: come back in October.
              <br />
              Bring the linen shirt.
              <br />
              Eat slower.
            </div>
            <div className="mt-4 font-script text-base text-ink-soft">
              — Maya, last night in Alfama
            </div>
          </div>

          <div className="col-span-12 rounded-3xl bg-paper p-3 shadow-card md:col-span-4">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-paper-deep">
              <svg viewBox="0 0 200 200" className="h-full w-full">
                <path
                  d="M20,130 C60,80 120,170 190,60"
                  fill="none"
                  stroke="oklch(0.55 0.2 258)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                {[
                  [20, 130],
                  [80, 110],
                  [140, 150],
                  [190, 60],
                ].map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="5"
                    fill="oklch(0.7 0.19 45)"
                  />
                ))}
              </svg>
            </div>
            <div className="px-2 py-3 font-script text-lg text-ink-soft">
              "a coastline of small joys."
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Postcard({
  img,
  caption,
  className = "",
  rotate = "0deg",
}: {
  img: StaticImageData;
  caption: string;
  className?: string;
  rotate?: string;
}) {
  return (
    <div className={className} style={{ transform: `rotate(${rotate})` }}>
      <div className="overflow-hidden rounded-3xl bg-paper p-3 shadow-postcard">
        <div className="aspect-[4/3] overflow-hidden rounded-2xl">
          <Image
            src={img}
            alt={caption}
            width={1280}
            height={960}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="px-2 py-3 font-script text-xl">{caption}</div>
      </div>
    </div>
  );
}
