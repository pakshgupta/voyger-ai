"use client";

import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import morocco from "@/assets/dest-morocco.jpg";
import santorini from "@/assets/dest-santorini.jpg";
import udaipur from "@/assets/dest-udaipur.jpg";
import { CloudSun, Coins, MapPin, Pin } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** How long each destination stays on screen. */
const SLIDE_MS = 6000;

interface Slide {
  photo: StaticImageData;
  alt: string;
  place: string;
  title: string;
  when: string;
  temp: string;
  rows: { time: string; title: string; note: string; food?: boolean; pinned?: boolean }[];
  budget: { used: string; of: string };
  /** Widths (%) of stay, getting there, and meals/sights in the budget bar. */
  bar: [number, number, number];
  /** Required credit for a licensed photo (CC BY), shown on the photo. */
  credit?: { text: string; url: string };
}

// Sample trips, to show what a Voyager plan looks like. Real places, rough
// but realistic prices.
const SLIDES: Slide[] = [
  {
    photo: udaipur,
    alt: "The carved sandstone balconies of the City Palace in Udaipur",
    place: "Udaipur, Rajasthan",
    title: "Udaipur, lakes and palaces",
    when: "14 – 17 Jan · 2 travelers",
    temp: "24°",
    rows: [
      { time: "09:00", title: "City Palace, at opening", note: "Before the tour groups · ₹600 for two", pinned: true },
      { time: "13:00", title: "Thali at Natraj", note: "Rajasthani thali · about ₹700", food: true },
      { time: "17:30", title: "Sunset boat on Lake Pichola", note: "From Rameshwar Ghat · ₹1,000" },
    ],
    budget: { used: "₹24,600", of: "₹30,000" },
    bar: [36, 30, 16],
    credit: {
      text: "Photo: Hirumon, CC BY 3.0",
      url: "https://commons.wikimedia.org/wiki/File:City_Palace_Udaipur_Rajasthan_India.JPG",
    },
  },
  {
    photo: kyoto,
    alt: "Cherry blossom over a temple roof in Kyoto",
    place: "Kyoto, Japan",
    title: "Kyoto, slow and green",
    when: "12 – 15 Apr · 2 travelers",
    temp: "18°",
    rows: [
      { time: "08:30", title: "Fushimi Inari, early", note: "Before the crowds · free", pinned: true },
      { time: "12:30", title: "Lunch at Vermillion", note: "Local café · about ¥2,400", food: true },
      { time: "15:00", title: "Tofuku-ji gardens", note: "Moss and maples · ¥600" },
    ],
    budget: { used: "¥118,000", of: "¥140,000" },
    bar: [46, 14, 20],
  },
  {
    photo: santorini,
    alt: "White houses and blue domes above the sea in Santorini",
    place: "Santorini, Greece",
    title: "Santorini, sea and sunsets",
    when: "3 – 7 Jun · 2 travelers",
    temp: "26°",
    rows: [
      { time: "09:00", title: "Fira to Oia cliff walk", note: "Caldera views · free" },
      { time: "13:30", title: "Lunch at Metaxy Mas", note: "Cretan taverna · about €60", food: true },
      { time: "19:30", title: "Sunset at Oia castle", note: "Go 40 min early · free", pinned: true },
    ],
    budget: { used: "€1,650", of: "€2,000" },
    bar: [50, 18, 14],
  },
  {
    photo: iceland,
    alt: "A waterfall on Iceland's south coast",
    place: "South Iceland",
    title: "Iceland's south coast",
    when: "18 – 22 Sep · 3 travelers",
    temp: "9°",
    rows: [
      { time: "08:00", title: "Seljalandsfoss", note: "Walk behind the falls · free" },
      { time: "12:30", title: "Fish soup in Vík", note: "Small café · about ISK 9,000", food: true },
      { time: "15:00", title: "Reynisfjara beach", note: "Black sand · keep back from waves", pinned: true },
    ],
    budget: { used: "ISK 410,000", of: "ISK 450,000" },
    bar: [44, 26, 21],
  },
  {
    photo: morocco,
    alt: "A colourful courtyard in Marrakech",
    place: "Marrakech, Morocco",
    title: "Marrakech, colour and spice",
    when: "8 – 11 Mar · 2 travelers",
    temp: "24°",
    rows: [
      { time: "09:30", title: "Jardin Majorelle", note: "Go early · MAD 170", pinned: true },
      { time: "13:00", title: "Lunch at Café Clock", note: "Rooftop · about MAD 220", food: true },
      { time: "17:00", title: "Jemaa el-Fnaa", note: "Evening food stalls · free" },
    ],
    budget: { used: "MAD 9,800", of: "MAD 12,000" },
    bar: [42, 16, 24],
  },
];

/**
 * The landing hero's photo and plan card, rotating through sample trips:
 * photos crossfade with a slow zoom, and the plan card rewrites itself to
 * match. Pauses on hover and stays still for people who prefer less motion.
 */
export function HeroShowcase() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = SLIDES[index]!;

  useEffect(() => {
    if (reduce || paused) return;

    const timer = window.setTimeout(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      SLIDE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [index, paused, reduce]);

  return (
    <div
      className="relative mx-auto w-full max-w-md lg:max-w-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Photos: every slide is mounted so the next one is already loaded. */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-ocean-900 sm:aspect-square lg:aspect-[5/6]">
        {SLIDES.map((s, i) => {
          const active = i === index;

          return (
            <motion.div
              key={s.place}
              className="absolute inset-0"
              initial={false}
              animate={{ opacity: active ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 1.2, ease: "easeInOut" }}
              aria-hidden={!active}
            >
              <motion.div
                className="size-full"
                initial={false}
                animate={{ scale: active && !reduce ? 1 : 1.08 }}
                transition={{
                  duration: active ? SLIDE_MS / 1000 + 1.2 : 0,
                  ease: "linear",
                }}
              >
                <Image
                  src={s.photo}
                  alt={active ? s.alt : ""}
                  priority={i === 0}
                  className="size-full object-cover"
                  sizes="(min-width: 1024px) 520px, 90vw"
                />
              </motion.div>
            </motion.div>
          );
        })}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-ink/10" />

        {slide.credit && (
          <a
            href={slide.credit.url}
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-2 right-3 z-10 text-[0.625rem] text-white/75 hover:text-white"
          >
            {slide.credit.text}
          </a>
        )}

        {/* Where we are, top left. */}
        <AnimatePresence mode="wait">
          <motion.p
            key={slide.place}
            className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink shadow-soft backdrop-blur"
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
          >
            <MapPin className="size-3.5 text-ocean-700" aria-hidden />
            {slide.place}
          </motion.p>
        </AnimatePresence>

        {/* Slide picker, top right: each dot fills while its slide shows. */}
        <div className="absolute right-4 top-4 flex gap-1.5" role="tablist" aria-label="Sample trips">
          {SLIDES.map((s, i) => (
            <button
              key={s.place}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={s.title}
              onClick={() => setIndex(i)}
              className={cn(
                "relative h-1.5 overflow-hidden rounded-full bg-white/45 transition-[width] duration-300",
                i === index ? "w-8" : "w-1.5 hover:bg-white/70",
              )}
            >
              {i === index && (
                <motion.span
                  key={`${index}-${paused}`}
                  className="absolute inset-y-0 left-0 bg-white"
                  initial={{ width: reduce || paused ? "100%" : "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: reduce || paused ? 0 : SLIDE_MS / 1000, ease: "linear" }}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* The plan card, rewriting itself for each trip. */}
      <div className="relative -mt-40 px-4 sm:-mt-48 sm:px-8 lg:absolute lg:-left-16 lg:bottom-8 lg:mt-0 lg:w-[22rem] lg:px-0">
        <div
          className="overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
          aria-live="polite"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.title}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <div>
                  <p className="text-sm font-bold">{slide.title}</p>
                  <p className="text-xs text-ink-mute">{slide.when}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-lagoon-50 px-2 py-0.5 text-xs font-semibold text-lagoon-800">
                  <CloudSun className="size-3.5" aria-hidden /> {slide.temp}
                </span>
              </div>

              <div className="px-4 pt-3">
                <div className="flex gap-1.5 text-xs font-semibold">
                  {["Day 1", "Day 2", "Day 3", "Day 4"].map((d, i) => (
                    <span
                      key={d}
                      className={cn(
                        "rounded-md px-2.5 py-1",
                        i === 1 ? "bg-ocean-700 text-white" : "bg-paper-deep text-ink-soft",
                      )}
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <ul className="mt-1 divide-y divide-line">
                  {slide.rows.map((row, i) => {
                    const Icon = row.food ? Coins : MapPin;

                    return (
                      <motion.li
                        key={row.title}
                        className="flex items-start gap-3 py-2.5"
                        initial={reduce ? false : { opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: 0.1 + i * 0.08 }}
                      >
                        <span className="w-11 shrink-0 pt-0.5 text-xs font-semibold tabular-nums text-ink-mute">
                          {row.time}
                        </span>
                        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-paper-deep text-ink-soft">
                          <Icon className="size-3.5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 text-sm font-semibold">
                            {row.title}
                            {row.pinned && (
                              <Pin className="size-3 text-ocean-600" aria-label="Pinned" />
                            )}
                          </span>
                          <span className="block text-xs text-ink-mute">{row.note}</span>
                        </span>
                      </motion.li>
                    );
                  })}
                </ul>
              </div>

              <div className="mx-4 mb-4 mt-2 rounded-xl bg-paper p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-moss-700">Fits your budget</span>
                  <span className="text-ink-mute">
                    {slide.budget.used} of {slide.budget.of}
                  </span>
                </div>
                <div className="relative mt-2 flex h-2 overflow-hidden rounded-full bg-paper-deeper">
                  {(["bg-ocean-600", "bg-gold-300", "bg-sunset-400"] as const).map((color, i) => (
                    <motion.span
                      key={color}
                      className={cn("h-full", color)}
                      initial={reduce ? false : { width: 0 }}
                      animate={{ width: `${slide.bar[i]}%` }}
                      transition={{ duration: 0.6, delay: 0.25 + i * 0.12, ease: "easeOut" }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
