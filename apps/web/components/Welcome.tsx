"use client";
import hero from "@/assets/hero-island.jpg";
import illo from "@/assets/onboarding-illustration.jpg";
import { ArrowRight, BookHeart, Compass, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Welcome() {
  return (
    <div className="min-h-screen paper-grain">
      <div className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 gap-12 px-6 py-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-16">
        {/* Left: copy */}
        <div className="order-2 lg:order-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-paper-deep px-3 py-1.5 text-xs font-medium text-ink-soft">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-gradient-ocean text-[10px] font-bold text-primary-foreground">
              V
            </span>
            Voyager AI · v1.0
          </div>

          <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            Plan beautifully.
            <br />
            Travel calmly.
            <br />
            <span className="text-primary">Remember forever.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            Voyager is your quiet, thoughtful travel companion. It plans your
            days from real places, checks the weather, lets you compare and
            choose, and keeps the moments you want to remember.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3.5 text-sm font-semibold text-background shadow-lift transition-transform hover:-translate-y-0.5"
            >
              Begin your journey
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-paper px-6 py-3.5 text-sm font-semibold text-foreground hover:bg-paper-deep"
            >
              I have an account
            </Link>
          </div>

          <div className="mt-14 grid grid-cols-3 gap-6 border-t border-border pt-8">
            {[
              { icon: Sparkles, k: "AI planning", v: "Real places, checked" },
              { icon: Compass, k: "Your choices", v: "Compare and rebuild" },
              { icon: BookHeart, k: "Memories", v: "Moments that last" },
            ].map(({ icon: Icon, k, v }) => (
              <div key={k}>
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-paper-deep text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="mt-3 text-sm font-semibold">{k}</div>
                <div className="text-xs text-ink-soft">{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: photo collage */}
        <div className="relative order-1 lg:order-2">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-lift">
            <Image
              src={hero}
              alt="Tropical island at golden hour"
              width={1920}
              height={1280}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-8">
              <div className="font-script text-2xl text-white/90">
                Maldives, March
              </div>
              <div className="font-display text-3xl font-bold text-white">
                Day three at sea
              </div>
            </div>
          </div>

          <div className="absolute -bottom-8 -left-8 hidden w-56 rotate-[-6deg] overflow-hidden rounded-2xl bg-paper p-3 shadow-postcard sm:block">
            <Image
              src={illo}
              alt="Travel journal sketch"
              width={1280}
              height={1280}
              className="aspect-square w-full rounded-xl object-cover"
              loading="lazy"
            />
            <div className="px-1 pb-1 pt-2 font-script text-lg leading-tight">
              "the best souvenir is the story."
            </div>
          </div>

          <div className="glass absolute -right-4 top-8 w-60 rounded-2xl p-4 shadow-card sm:-right-10">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-soft">
              <span className="h-2 w-2 animate-pulse-soft rounded-full bg-nature" />
              Voyager is planning
            </div>
            <div className="mt-2 font-display text-lg font-semibold leading-snug">
              "12 sunny days in Lisbon, May 4–15"
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-paper-deep">
              <div className="h-full w-3/4 rounded-full bg-gradient-ocean" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
