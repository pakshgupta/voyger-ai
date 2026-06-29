"use client";

import Image from "next/image";
import Link from "next/link";

import {
  ArrowRight,
  Brain,
  CalendarDays,
  Sparkles,
  Thermometer,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { Recommendation } from "../types";
import { RecommendationReasons } from "./RecommendationReasons";

interface HeroRecommendationProps {
  recommendation: Recommendation;
}

export function HeroRecommendation({
  recommendation,
}: HeroRecommendationProps) {
  return (
    <section className="space-y-8">
      {/* Heading */}

      <div className="flex items-end justify-between">
        <div>
          <div className="font-script text-2xl text-ink-soft">
            Where to go next
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Quietly chosen for you.
          </h1>

          <p className="mt-3 max-w-2xl text-ink-soft">
            Voyager learns from every journey you've taken, every photo you've
            loved, and every place where you stayed a little longer.
          </p>
        </div>

        <Button variant="ghost" asChild className="hidden rounded-full md:flex">
          <Link href="/travel-dna">
            View Travel DNA
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* Hero */}

      <div className="grid gap-6 lg:grid-cols-[1.45fr_380px]">
        {/* Image */}

        <div className="relative overflow-hidden rounded-[32px] shadow-xl">
          <Image
            src={recommendation.coverImage}
            alt={recommendation.title}
            width={1200}
            height={900}
            className="h-full min-h-[620px] w-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

          <Badge className="absolute right-6 top-6 rounded-full bg-[#FBBF24] px-4 py-2 text-black">
            ⭐ {recommendation.recommendationScore}% Match
          </Badge>

          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="mb-4 inline-flex items-center rounded-full bg-white/15 px-4 py-2 backdrop-blur">
              <Sparkles className="mr-2 h-4 w-4" />
              Voyager's Best Pick
            </div>

            <h2 className="font-display text-5xl font-bold">
              {recommendation.title}
            </h2>

            <p className="mt-5 max-w-2xl leading-8 text-white/90">
              {recommendation.generatedReason}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button className="rounded-full">Start Planning</Button>

              <Button variant="secondary" className="rounded-full">
                Save for Later
              </Button>
            </div>
          </div>
        </div>

        {/* Sidebar */}

        <div className="space-y-5">
          <RecommendationReasons recommendation={recommendation} />

          {/* Memory */}

          {recommendation.basedOnTrips.length > 0 && (
            <div className="overflow-hidden rounded-[28px] bg-paper shadow-card">
              <Image
                src={recommendation.basedOnTrips[0]!.coverImage}
                alt={recommendation.basedOnTrips[0]!.destination}
                width={700}
                height={400}
                className="h-48 w-full object-cover"
              />

              <div className="space-y-3 p-5">
                <div className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                  Inspired By
                </div>

                <h3 className="text-xl font-semibold">
                  {recommendation.basedOnTrips[0]!.destination}
                </h3>

                <p className="text-sm leading-7 text-ink-soft">
                  {recommendation?.basedOnTrips[0]!.reason}
                </p>
              </div>
            </div>
          )}

          {/* Summary */}

          <div className="rounded-[28px] bg-paper p-6 shadow-card">
            <div className="mb-5 flex items-center gap-3">
              <Brain className="h-5 w-5 text-primary" />

              <span className="font-semibold">Recommendation Snapshot</span>
            </div>

            <div className="space-y-4">
              <InfoRow
                icon={<CalendarDays className="h-4 w-4" />}
                label="Best Travel Window"
                value={recommendation.travelWindow.month}
              />

              <InfoRow
                icon={<Thermometer className="h-4 w-4" />}
                label="Average Weather"
                value={`${recommendation.travelWindow.averageTemperature}°C`}
              />

              <InfoRow
                icon={<Sparkles className="h-4 w-4" />}
                label="AI Confidence"
                value={`${recommendation.aiConfidence}%`}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-background px-4 py-4">
      <div className="flex items-center gap-3">
        {icon}

        <span className="text-sm text-muted-foreground">{label}</span>
      </div>

      <span className="font-semibold">{value}</span>
    </div>
  );
}
