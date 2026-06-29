"use client";

import { AppShell } from "@/components/app-shell";
import {
  ArrowRight,
  Heart,
  MapPin,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Msg = { who: "ai" | "you"; text: string; chips?: string[] };

const conversation: Msg[] = [
  { who: "ai", text: "Hi Maya — where are we dreaming of going next?" },
  { who: "you", text: "Somewhere warm but not too touristy. Maybe Portugal." },
  {
    who: "ai",
    text: "Lovely. Lisbon, the Algarve, or the Azores? Or shall I surprise you?",
  },
  { who: "you", text: "Let's start with Lisbon, plus a few days by the sea." },
  {
    who: "ai",
    text: "Beautiful. How long are we away, and with whom?",
    chips: ["Just me", "Couple", "Family", "Friends"],
  },
];

export default function Plan() {
  const router = useRouter();
  const [progress, setProgress] = useState(58);

  return (
    <AppShell>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-10 lg:grid-cols-[1.3fr_1fr]">
        {/* Conversation */}
        <div className="rounded-[2rem] bg-paper p-6 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-ocean text-primary-foreground shadow-soft">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display text-lg font-bold">Voyager</div>
              <div className="flex items-center gap-1.5 text-xs text-ink-soft">
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-nature" />
                listening
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-5">
            {conversation.map((m, i) => (
              <div key={i} className={m.who === "ai" ? "" : "flex justify-end"}>
                <div
                  className={`max-w-[80%] rounded-3xl px-5 py-3.5 text-[15px] leading-relaxed ${
                    m.who === "ai"
                      ? "bg-paper-deep text-foreground"
                      : "bg-gradient-ocean text-primary-foreground shadow-soft"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pl-1">
              {conversation.at(-1)?.chips?.map((c) => (
                <button
                  key={c}
                  className="rounded-full border border-border bg-paper px-4 py-2 text-sm font-medium hover:border-primary hover:bg-primary/5 hover:text-primary"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-border bg-paper p-2 shadow-soft">
            <input
              className="flex-1 bg-transparent px-4 py-2 outline-none placeholder:text-ink-soft/50"
              placeholder="Type your answer, or let Voyager suggest..."
            />
            <button
              onClick={() => router.push("/planning")}
              className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background"
            >
              Next <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Live plan sidebar */}
        <aside className="space-y-5">
          <div className="rounded-3xl bg-gradient-dawn p-6 shadow-card">
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Plan taking shape
            </div>
            <div className="mt-2 font-display text-2xl font-bold leading-tight">
              Lisbon & the Atlantic coast, 12 days
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-paper">
              <div
                className="h-full rounded-full bg-gradient-ocean transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs text-ink-soft">
              <span>{progress}% complete</span>
              <button
                onClick={() => setProgress(Math.min(100, progress + 10))}
                className="font-semibold text-primary"
              >
                Continue
              </button>
            </div>
          </div>

          {[
            { i: MapPin, k: "Where", v: "Lisbon → Sintra → Algarve" },
            { i: Users, k: "Who", v: "2 travelers" },
            { i: Heart, k: "Vibe", v: "Slow, food-first, coastal" },
            { i: Wallet, k: "Budget", v: "€2,800 estimate" },
          ].map(({ i: I, k, v }) => (
            <div
              key={k}
              className="flex items-start gap-3 rounded-2xl bg-paper p-4 shadow-soft"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/8 text-primary">
                <I className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  {k}
                </div>
                <div className="truncate font-display text-base font-bold">
                  {v}
                </div>
              </div>
            </div>
          ))}

          <Link
            href="/planning"
            className="flex items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3.5 text-sm font-semibold text-background shadow-lift"
          >
            Build my itinerary
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </AppShell>
  );
}
