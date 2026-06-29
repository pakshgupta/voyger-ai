import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import morocco from "@/assets/dest-morocco.jpg";
import santorini from "@/assets/dest-santorini.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, MapPin, Sparkles, Thermometer } from "lucide-react";
import { AppShell } from "./app-shell";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Discover — Voyager AI" },
      {
        name: "description",
        content: "Where to go next, based on the places you've loved before.",
      },
    ],
  }),
  component: Discover,
});

const recs = [
  {
    img: santorini,
    place: "Amalfi Coast, Italy",
    reason: "Because you loved slow coastal mornings in Lisbon.",
    match: 94,
    season: "Late April · 22°",
    days: "8 days",
  },
  {
    img: kyoto,
    place: "Kanazawa, Japan",
    reason: "Quieter than Kyoto, same gentle pace, twice the temples.",
    match: 89,
    season: "Early May · 19°",
    days: "10 days",
  },
  {
    img: iceland,
    place: "Faroe Islands",
    reason: "If Iceland felt rare, this will feel sacred.",
    match: 86,
    season: "August · 14°",
    days: "6 days",
  },
  {
    img: morocco,
    place: "Essaouira, Morocco",
    reason: "Coastal, slow, with the colors you photograph most.",
    match: 83,
    season: "March · 21°",
    days: "5 days",
  },
];

function Discover() {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex items-end justify-between">
          <div>
            <div className="font-script text-2xl text-ink-soft">
              Where to go next
            </div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Quietly chosen for you.
            </h1>
            <p className="mt-2 max-w-xl text-ink-soft">
              Based on the places you've loved, the seasons you travel in, and
              the small things you photograph most.
            </p>
          </div>
          <Link
            to="/travel-dna"
            className="hidden text-sm font-semibold text-primary hover:underline md:inline"
          >
            See your Travel DNA →
          </Link>
        </div>

        {/* Hero pick */}
        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="relative overflow-hidden rounded-[2rem] shadow-lift">
            <img
              src={santorini}
              alt="Coastal recommendation"
              width={1024}
              height={1280}
              className="h-full max-h-[34rem] w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute right-5 top-5 rounded-full bg-gold/95 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-foreground">
              94% match
            </div>
            <div className="absolute inset-x-0 bottom-0 p-8 text-white">
              <div className="font-script text-2xl opacity-90">
                Voyager's top pick for you
              </div>
              <h2 className="font-display text-4xl font-extrabold sm:text-5xl">
                The Amalfi Coast
              </h2>
              <p className="mt-3 max-w-lg text-sm opacity-90">
                Cliff towns, lemon groves, slow ferry rides. Late April hits
                your favorite weather, and it pairs perfectly with the way you
                loved Lisbon.
              </p>
              <button className="mt-5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink shadow-soft">
                Draft this trip
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl bg-paper p-5 shadow-soft">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Why this, why now
              </div>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                <li>• Matches your "slow & coastal" pattern.</li>
                <li>• Best weather window opens in 6 weeks.</li>
                <li>• Three quiet villages you haven't been to.</li>
                <li>• Within your typical 8–12 day rhythm.</li>
              </ul>
            </div>
            <div className="overflow-hidden rounded-3xl">
              <img
                src={lisbon}
                alt="Past loved"
                width={1280}
                height={960}
                loading="lazy"
                className="h-40 w-full object-cover"
              />
              <div className="bg-paper p-4 font-script text-lg text-ink-soft">
                "Because you loved Lisbon, May 2025."
              </div>
            </div>
          </div>
        </div>

        {/* More picks */}
        <h3 className="mt-14 font-display text-2xl font-bold">
          More journeys for you
        </h3>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {recs.map((r) => (
            <div
              key={r.place}
              className="overflow-hidden rounded-3xl bg-paper shadow-card"
            >
              <div className="relative aspect-[4/5]">
                <img
                  src={r.img}
                  alt={r.place}
                  width={1024}
                  height={1280}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                  {r.match}% match
                </div>
              </div>
              <div className="p-5">
                <div className="font-display text-xl font-bold">{r.place}</div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {r.reason}
                </p>
                <div className="mt-4 flex items-center gap-3 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1">
                    <Thermometer className="h-3 w-3" /> {r.season}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {r.days}
                  </span>
                </div>
                <button className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background">
                  <MapPin className="h-3 w-3" /> Draft trip
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
