import { Bell, Compass, Sparkles, Sun } from "lucide-react";
import { notFound } from "next/navigation";

import { Logo } from "@/components/brand/Logo";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldsDemo } from "./fields-demo";

export const metadata = { title: "Design system", robots: { index: false } };

interface Swatch {
  name: string;
  className: string;
  note: string;
}

const ROLES: {
  feeling: string;
  why: string;
  swatches: Swatch[];
}[] = [
  {
    feeling: "Comfortable",
    why: "Warm off-white feels like paper and sand. It lowers the guard that stark white raises, so the app feels like a place to relax.",
    swatches: [
      { name: "paper", className: "bg-paper border", note: "Page" },
      { name: "card", className: "bg-card border", note: "Raised cards" },
      { name: "paper-deep", className: "bg-paper-deep", note: "Wells, chips" },
      { name: "paper-deeper", className: "bg-paper-deeper", note: "Hover" },
    ],
  },
  {
    feeling: "Safe and trusted",
    why: "Deep blue is the most trusted hue worldwide. It carries every action and the navigation, so people always know where to tap.",
    swatches: [
      { name: "ocean-700", className: "bg-ocean-700", note: "Primary action" },
      { name: "ocean-800", className: "bg-ocean-800", note: "Hover" },
      { name: "ocean-500", className: "bg-ocean-500", note: "Focus ring" },
      { name: "ocean-50", className: "bg-ocean-50 border", note: "Info tint" },
    ],
  },
  {
    feeling: "Refreshed",
    why: "Teal reads as clear water and clean air. Use it where the product should feel light: weather, nature, rest, and finishing things.",
    swatches: [
      { name: "lagoon-700", className: "bg-lagoon-700", note: "Text on light" },
      { name: "lagoon-500", className: "bg-lagoon-500", note: "Icons, fills" },
      { name: "lagoon-300", className: "bg-lagoon-300", note: "Illustration" },
      {
        name: "lagoon-50",
        className: "bg-lagoon-50 border",
        note: "Fresh tint",
      },
    ],
  },
  {
    feeling: "Enjoyable",
    why: "Sunset orange is warmth and hospitality. Reserved for AI moments and one emphasis per screen, so it always feels like a treat, never noise.",
    swatches: [
      { name: "sunset-500", className: "bg-sunset-500", note: "Decoration" },
      { name: "sunset-600", className: "bg-sunset-600", note: "Accent button" },
      { name: "sunset-700", className: "bg-sunset-700", note: "Text" },
      { name: "sunset-50", className: "bg-sunset-50 border", note: "AI tint" },
    ],
  },
  {
    feeling: "Rewarding",
    why: "Gold signals reward: badges, matches, milestones. Dark text on gold keeps it readable.",
    swatches: [
      { name: "gold", className: "bg-gold", note: "Achievements" },
      { name: "gold-300", className: "bg-gold-300", note: "Glow" },
      { name: "gold-100", className: "bg-gold-100 border", note: "Tint" },
    ],
  },
  {
    feeling: "Honest",
    why: "Green and red mean only success and error, nothing else, so they stay trustworthy when they appear.",
    swatches: [
      { name: "moss-700", className: "bg-moss-700", note: "Success" },
      { name: "moss-50", className: "bg-moss-50 border", note: "Success tint" },
      { name: "brick-600", className: "bg-brick-600", note: "Error" },
      { name: "brick-50", className: "bg-brick-50 border", note: "Error tint" },
    ],
  },
];

/** Dev-only styleguide. Not available in production builds. */
export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="paper-grain min-h-dvh">
      <div className="mx-auto max-w-5xl space-y-16 px-6 py-12">
        <header className="space-y-4">
          <Logo />
          <p className="eyebrow text-sunset-700">Design system</p>
          <h1 className="heading-display">Colour, by feeling.</h1>
          <p className="lead max-w-2xl">
            Every colour has one emotional job. If a screen needs a new colour,
            ask which feeling it is for first.
          </p>
        </header>

        <section className="space-y-8">
          {ROLES.map((role) => (
            <div
              key={role.feeling}
              className="grid gap-4 md:grid-cols-[16rem_1fr] md:gap-8"
            >
              <div>
                <h2 className="heading-3">{role.feeling}</h2>
                <p className="mt-1 text-sm text-ink-soft">{role.why}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {role.swatches.map((s) => (
                  <div key={s.name}>
                    <div
                      className={`h-16 rounded-xl border-line ${s.className}`}
                    />
                    <p className="mt-2 text-sm font-semibold">{s.name}</p>
                    <p className="caption">{s.note}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="space-y-6">
          <h2 className="heading-2">In use</h2>

          <div className="flex flex-wrap items-center gap-3">
            <Button>Continue planning</Button>
            <Button variant="accent">
              <Sparkles /> Plan with Voyager
            </Button>
            <Button variant="secondary">Save for later</Button>
            <Button variant="outline">Share</Button>
            <Button variant="ghost">Skip</Button>
            <Button variant="destructive">Delete trip</Button>
            <Button loading>Saving…</Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">
              <Compass /> Planning
            </Badge>
            <Badge variant="fresh">
              <Sun /> 24° and sunny
            </Badge>
            <Badge variant="accent">
              <Sparkles /> Suggested by Voyager
            </Badge>
            <Badge variant="gold">92% match</Badge>
            <Badge variant="success">Booked</Badge>
            <Badge variant="destructive">Cancelled</Badge>
            <Badge variant="secondary">
              <Bell /> 2 reminders
            </Badge>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FieldsDemo />
            <div className="space-y-3">
              <Alert variant="info" title="Flights are almost ready">
                We will let you know when prices change.
              </Alert>
              <Alert variant="success">Your trip was saved.</Alert>
              <Alert variant="warning">Prices may be out of date.</Alert>
              <Alert variant="danger">We couldn&rsquo;t reach Voyager.</Alert>
            </div>
          </div>

          <div className="bg-gradient-dawn rounded-3xl border border-line p-8">
            <p className="eyebrow text-lagoon-700">Good morning</p>
            <p className="heading-2 mt-2">A calm, bright start to the day.</p>
            <p className="lead mt-2">
              The dawn gradient blends warmth (sunset) into freshness (lagoon).
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
