"use client";

import { ArrowRight, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * The landing page's first question, asked in the hero instead of behind a
 * sign-up wall: where, from where, how much, how long. It opens a free first
 * look at the trip (/preview); sign-up comes after, and the planner opens
 * with these answers already filled in.
 */

const BUDGETS = [10_000, 20_000, 30_000, 50_000];
const DAYS = [2, 3, 4, 5, 7];

/** Sample starting points, so the card is one tap from a real plan. */
const IDEAS = [
  { from: "Delhi", to: "Rishikesh", budget: 12_000, days: 3, travelers: 2 },
  { from: "Mumbai", to: "Goa", budget: 25_000, days: 4, travelers: 2 },
  { from: "Bengaluru", to: "Coorg", budget: 18_000, days: 3, travelers: 2 },
  { from: "Delhi", to: "Jaipur", budget: 15_000, days: 3, travelers: 3 },
];

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const short = (n: number) => (n >= 1000 ? `₹${n / 1000}k` : rupees(n));

export function TripStarter({ className }: { className?: string }) {
  const router = useRouter();
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [budget, setBudget] = useState("");
  const [days, setDays] = useState(3);
  const [travelers, setTravelers] = useState(2);
  const [error, setError] = useState<{ to?: string; from?: string }>({});

  const go = (v: {
    to: string;
    from: string;
    budget: string;
    days: number;
    travelers: number;
  }) => {
    const params = new URLSearchParams({ destination: v.to.trim() });
    if (v.from.trim()) params.set("origin", v.from.trim());
    if (Number(v.budget) > 0) params.set("budget", String(Number(v.budget)));
    params.set("days", String(v.days));
    params.set("travelers", String(v.travelers));
    // A first look first; signing up comes after, with these answers kept.
    router.push(`/preview?${params}`);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const problems = {
      ...(to.trim().length < 2 && { to: "Where would you like to go?" }),
      ...(from.trim().length < 2 && { from: "Where are you starting from?" }),
    };
    setError(problems);
    if (problems.to || problems.from) return;
    go({ to, from, budget, days, travelers });
  };

  return (
    <div
      id="start"
      className={cn("scroll-mt-24 rounded-2xl border border-line bg-card shadow-card", className)}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Where to?" error={error.to}>
            {(control) => (
              <Input
                {...control}
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setError((x) => ({ ...x, to: undefined }));
                }}
                placeholder="Manali, Goa, Udaipur…"
                maxLength={120}
              />
            )}
          </Field>
          <Field label="From" error={error.from}>
            {(control) => (
              <Input
                {...control}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setError((x) => ({ ...x, from: undefined }));
                }}
                placeholder="Your city"
                maxLength={120}
              />
            )}
          </Field>
        </div>

        <div className="space-y-1.5">
          <Field label="Total budget, everything included">
            {(control) => (
              <Input
                {...control}
                value={budget}
                onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="e.g. 20000"
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {BUDGETS.map((b) => (
              <Chip key={b} on={Number(budget) === b} onClick={() => setBudget(String(b))}>
                {short(b)}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-semibold">Days</legend>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => (
                <Chip key={d} on={days === d} onClick={() => setDays(d)}>
                  {d}
                </Chip>
              ))}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <span id="starter-travelers" className="block text-sm font-semibold">
              Travellers
            </span>
            <div
              role="group"
              aria-labelledby="starter-travelers"
              className="flex h-8 items-center gap-1 rounded-lg border border-input bg-card px-1"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Fewer travellers"
                disabled={travelers <= 1}
                onClick={() => setTravelers((n) => n - 1)}
              >
                <Minus />
              </Button>
              <output aria-live="polite" className="w-6 text-center text-sm font-semibold tabular-nums">
                {travelers}
              </output>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="More travellers"
                disabled={travelers >= 20}
                onClick={() => setTravelers((n) => n + 1)}
              >
                <Plus />
              </Button>
            </div>
          </div>
        </div>

        <Button type="submit" className="w-full">
          Show me what fits <ArrowRight />
        </Button>
      </form>

      <div className="border-t border-line bg-paper px-4 py-3 sm:px-5">
        <p className="text-xs font-semibold text-ink-soft">Or start from an idea</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {IDEAS.map((idea) => (
            <li key={idea.to}>
              <button
                type="button"
                onClick={() => go({ ...idea, budget: String(idea.budget) })}
                className="rounded-lg border border-line bg-card px-2.5 py-1.5 text-left text-xs transition-colors hover:border-ocean-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="font-semibold">
                  {idea.from} → {idea.to}
                </span>
                <span className="text-ink-mute">
                  {" "}
                  · {idea.days} days · {rupees(idea.budget)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 min-w-9 items-center justify-center rounded-lg border px-2.5 text-[0.8125rem] font-semibold tabular-nums transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        on
          ? "border-ocean-600 bg-ocean-50 text-ocean-900"
          : "border-line-strong bg-card text-ink-soft hover:border-ink-mute hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
