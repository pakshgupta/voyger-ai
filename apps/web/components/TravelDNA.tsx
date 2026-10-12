"use client";

import { AppShell } from "@/components/app-shell";
import { Sparkles } from "lucide-react";

const traits = [
  { label: "Slow pace", value: 92 },
  { label: "Coastal", value: 78 },
  { label: "Food-led", value: 88 },
  { label: "Quiet over crowded", value: 81 },
  { label: "Walks a lot", value: 95 },
  { label: "Spring traveler", value: 73 },
];

export default function TravelDNA() {
  // radar
  const N = traits.length;
  const cx = 200,
    cy = 200,
    r = 150;
  const pts = traits.map((t, i) => {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    const rv = (t.value / 100) * r;
    return [cx + Math.cos(a) * rv, cy + Math.sin(a) * rv] as const;
  });
  const path =
    pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ") + " Z";

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="rounded-[2rem] bg-gradient-ocean p-10 text-primary-foreground shadow-lift">
          <div className="font-script text-2xl opacity-85">
            Your travel year, decoded
          </div>
          <h1 className="mt-2 font-display text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            You're a Coastal Wanderer.
          </h1>
          <p className="mt-4 max-w-xl text-lg opacity-90">
            You travel like you read: slowly, in long sittings, on warm
            afternoons. Your favorite hour is golden, your favorite meal is the
            second one.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-3xl bg-paper p-6 shadow-card sm:p-8">
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Your travel radar
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold">
              How you move through the world
            </h2>
            <div className="mt-4 grid place-items-center">
              <svg
                viewBox="0 0 400 400"
                className="aspect-square w-full max-w-md"
              >
                {[0.25, 0.5, 0.75, 1].map((s) => (
                  <polygon
                    key={s}
                    points={Array.from({ length: N }, (_, i) => {
                      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
                      return `${cx + Math.cos(a) * r * s},${cy + Math.sin(a) * r * s}`;
                    }).join(" ")}
                    fill="none"
                    stroke="oklch(0.9 0.018 75)"
                    strokeWidth="1"
                  />
                ))}
                {traits.map((_, i) => {
                  const a = (i / N) * Math.PI * 2 - Math.PI / 2;
                  return (
                    <line
                      key={i}
                      x1={cx}
                      y1={cy}
                      x2={cx + Math.cos(a) * r}
                      y2={cy + Math.sin(a) * r}
                      stroke="oklch(0.9 0.018 75)"
                    />
                  );
                })}
                <path
                  d={path}
                  fill="oklch(0.55 0.2 258 / 0.18)"
                  stroke="oklch(0.55 0.2 258)"
                  strokeWidth="2"
                />
                {pts.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="5"
                    fill="oklch(0.7 0.19 45)"
                  />
                ))}
                {traits.map((t, i) => {
                  const a = (i / N) * Math.PI * 2 - Math.PI / 2;
                  const x = cx + Math.cos(a) * (r + 26);
                  const y = cy + Math.sin(a) * (r + 26);
                  return (
                    <text
                      key={t.label}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontFamily="Plus Jakarta Sans"
                      fontSize="12"
                      fontWeight="700"
                      fill="oklch(0.22 0.03 255)"
                    >
                      {t.label}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="space-y-5">
            <Insight
              color="bg-primary/10 text-primary"
              title="Top vibe"
              value="Slow & coastal"
              detail="9 of your last 10 trips ended near water."
            />
            <Insight
              color="bg-sunset/15 text-sunset-700"
              title="Signature hour"
              value="6:47 PM"
              detail="Most photos taken right before sunset."
            />
            <Insight
              color="bg-gold/30 text-gold-foreground"
              title="Favorite city"
              value="Lisbon"
              detail="Visited 3 times. You always go back in spring."
            />
            <Insight
              color="bg-nature/10 text-nature"
              title="You'd love next"
              value="The Amalfi Coast"
              detail="It matches your radar 94%."
            />

            <div className="rounded-3xl bg-paper p-6 shadow-soft">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Voyager's quiet read
              </div>
              <p className="mt-3 font-display text-lg leading-snug">
                "You travel to slow your life down, not speed it up. Don't
                apologize for that."
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Insight({
  color,
  title,
  value,
  detail,
}: {
  color: string;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-3xl bg-paper p-6 shadow-soft">
      <div
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${color}`}
      >
        {title}
      </div>
      <div className="mt-3 font-display text-3xl font-extrabold">{value}</div>
      <div className="mt-1 text-sm text-ink-soft">{detail}</div>
    </div>
  );
}
