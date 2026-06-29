"use client";

import illo from "@/assets/onboarding-illustration.jpg";
import { ArrowRight, Heart, MapPin, Plane, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const steps = [
  {
    eyebrow: "01 · Meet Voyager",
    title: "Your quiet, thoughtful travel companion.",
    body: "Voyager listens, plans, and adapts. No noisy dashboards, no robotic chat — just a calm presence that helps you travel beautifully.",
    icon: Sparkles,
  },
  {
    eyebrow: "02 · A little about you",
    title: "We'll learn how you love to travel.",
    body: "Slow mornings or sunrise hikes? Cities or coastlines? Voyager learns your rhythm so every plan feels made for you.",
    icon: Heart,
  },
  {
    eyebrow: "03 · Where to first?",
    title: "Tell us a place that's calling your name.",
    body: "It can be a city, a region, or just a feeling. Voyager turns it into a trip — flights, stays, routes, and quiet local moments.",
    icon: MapPin,
  },
];

export default function OnBoarding() {
  const [step, setStep] = useState(0);
  const router = useRouter();
  const s = steps[step];
  const Icon = s?.icon;

  return (
    <div className="min-h-screen paper-grain">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-2">
        {/* Image side */}
        <div className="relative hidden bg-gradient-dawn lg:block">
          <div className="absolute inset-0 grid place-items-center p-12">
            <div className="relative w-full max-w-md">
              <div className="animate-float overflow-hidden rounded-[2rem] bg-paper p-6 shadow-lift">
                <Image
                  src={illo}
                  alt="Watercolor travel illustration"
                  width={1280}
                  height={1280}
                  className="aspect-square w-full rounded-2xl object-cover"
                />
                <div className="px-2 pb-1 pt-4">
                  <div className="font-script text-2xl text-ink-soft">
                    From a postcard…
                  </div>
                  <div className="font-display text-2xl font-bold">
                    to a journey worth keeping.
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-6 -right-6 rotate-[6deg] rounded-2xl bg-gold/90 px-5 py-3 font-script text-xl shadow-card">
                Hello, traveler ✦
              </div>
            </div>
          </div>
        </div>

        {/* Copy side */}
        <div className="flex flex-col justify-between p-8 sm:p-12 lg:p-16">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-ink-soft"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-ocean text-primary-foreground">
              <Plane className="h-3.5 w-3.5 -rotate-45" />
            </span>
            <span className="font-display font-bold">Voyager</span>
          </Link>

          <div className="my-auto py-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-paper-deep px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-soft">
              {Icon && <Icon className="h-3.5 w-3.5 text-primary" />}
              {s?.eyebrow}
            </div>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {s?.title}
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
              {s?.body}
            </p>

            {step === 1 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {[
                  "Slow mornings",
                  "Local food",
                  "Hidden gems",
                  "Sunrise hikes",
                  "Museums",
                  "Beaches",
                  "Markets",
                  "Roadtrips",
                ].map((t) => (
                  <button
                    key={t}
                    className="rounded-full border border-border bg-paper px-4 py-2 text-sm font-medium hover:border-primary hover:bg-primary/5 hover:text-primary"
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="mt-8 max-w-md">
                <div className="rounded-2xl border border-border bg-paper p-4 shadow-soft">
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    A place calling you
                  </label>
                  <input
                    className="mt-2 w-full bg-transparent font-display text-2xl font-semibold outline-none placeholder:text-ink-soft/40"
                    placeholder="Lisbon, Portugal"
                    defaultValue="Lisbon, Portugal"
                  />
                </div>
                <p className="mt-3 text-xs text-ink-soft">
                  Voyager will draft a first version. You can change everything
                  later.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {steps.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step ? "w-8 bg-primary" : "w-4 bg-border"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              {step > 0 && (
                <button
                  onClick={() => setStep(step - 1)}
                  className="rounded-full px-5 py-3 text-sm font-semibold text-ink-soft hover:text-foreground"
                >
                  Back
                </button>
              )}
              <button
                onClick={() =>
                  step === steps.length - 1
                    ? router.push("/home")
                    : setStep(step + 1)
                }
                className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background shadow-lift hover:-translate-y-0.5"
              >
                {step === steps.length - 1 ? "Enter Voyager" : "Continue"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
