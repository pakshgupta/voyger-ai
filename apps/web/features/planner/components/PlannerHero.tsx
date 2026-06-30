"use client";

import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { PlannerHero as PlannerHeroType } from "../types";

interface PlannerHeroProps {
  hero: PlannerHeroType;
}

export function PlannerHero({ hero }: PlannerHeroProps) {
  return (
    <section className="mx-auto flex min-h-[80vh] max-w-6xl flex-col items-center justify-center px-6 text-center">
      <span className="rounded-full bg-white px-5 py-2 text-sm shadow-sm">
        Voyager AI Journey Designer
      </span>

      <h1 className="mt-10 max-w-5xl text-6xl font-bold leading-tight lg:text-8xl">
        {hero.title}
      </h1>

      <p className="mt-8 max-w-3xl text-xl leading-9 text-muted-foreground">
        {hero.subtitle}
      </p>

      <div className="mt-14 flex w-full max-w-2xl rounded-full bg-white p-3 shadow-xl">
        <Input
          placeholder={hero.searchPlaceholder}
          className="border-none text-lg shadow-none"
        />

        <Button size="lg" className="rounded-full">
          Begin
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}
