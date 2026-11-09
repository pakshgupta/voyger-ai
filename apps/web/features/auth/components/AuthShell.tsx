import Image from "next/image";
import { Suspense } from "react";

import heroIsland from "@/assets/hero-island.jpg";
import { Logo } from "@/components/brand/Logo";

import type { AuthMode } from "../lib/auth-errors";
import { AuthForm } from "./AuthForm";

const COPY: Record<AuthMode, { eyebrow: string; title: string; lead: string }> =
  {
    login: {
      eyebrow: "Welcome back",
      title: "Pick up where you left off.",
      lead: "Your trips, memories and Travel DNA are right where you left them.",
    },
    signup: {
      eyebrow: "Join Voyager",
      title: "Start your next story.",
      lead: "Create an account and Voyager will learn how you like to travel.",
    },
  };

/**
 * Split layout: the form on warm paper, a full-bleed photograph beside it on
 * large screens. On small screens the photo is dropped so the form comes first
 * and the page stays light.
 */
export function AuthShell({ mode }: { mode: AuthMode }) {
  const { eyebrow, title, lead } = COPY[mode];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="paper-grain flex flex-col px-6 py-8 sm:px-10 lg:px-16">
        <header>
          <Logo />
        </header>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <p className="eyebrow text-ocean-700">{eyebrow}</p>

          <h1 className="heading-1 mt-3 text-foreground">{title}</h1>

          <p className="lead mt-3">{lead}</p>

          <div className="mt-6">
            {/* The form reads ?next= on the client. */}
            <Suspense>
              <AuthForm mode={mode} />
            </Suspense>
          </div>
        </div>

        <footer className="caption">
          © {new Date().getFullYear()} Voyager. Voyager never books or charges
          anything.
        </footer>
      </main>

      <aside
        aria-hidden
        className="hidden bg-ocean-900 lg:sticky lg:top-0 lg:block lg:h-dvh"
      >
        <div className="relative size-full overflow-hidden">
          <Image
            src={heroIsland}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 52vw, 0px"
            className="object-cover"
          />

          {/* Keeps the quote readable on any part of the photograph. */}
          <div className="absolute inset-0 bg-linear-to-t from-ocean-900/90 via-ocean-900/25 to-ocean-900/10" />

          <figure className="absolute inset-x-0 bottom-0 p-12 xl:p-16">
            <blockquote className="heading-2 max-w-md text-white">
              A plan you can afford, built from real places, that you approve
              before anything is saved.
            </blockquote>

            <figcaption className="mt-4 max-w-md text-sm text-white/80">
              Hotels, restaurants and weather for your dates, checked against
              your budget. You stay in charge of every step.
            </figcaption>
          </figure>
        </div>
      </aside>
    </div>
  );
}
