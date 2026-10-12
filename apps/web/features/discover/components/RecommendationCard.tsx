"use client";

import Image from "next/image";
import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  Coins,
  MapPin,
  Sparkles,
  Thermometer,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { Recommendation } from "../types";

interface RecommendationCardProps {
  recommendation: Recommendation;
}

export function RecommendationCard({
  recommendation,
}: RecommendationCardProps) {
  return (
    <article className="group overflow-hidden rounded-[32px] bg-white shadow-sm ring-1 ring-black/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
      {/* Cover */}

      <div className="relative h-72 overflow-hidden">
        <Image
          src={recommendation.coverImage}
          alt={recommendation.title}
          width={700}
          height={700}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

        <Badge className="absolute left-5 top-5 rounded-full bg-white/90 text-black backdrop-blur">
          ⭐ {recommendation.recommendationScore}% Match
        </Badge>

        <div className="absolute bottom-5 left-5 right-5 text-white">
          <h3 className="text-3xl font-bold">{recommendation.title}</h3>

          <div className="mt-2 flex items-center gap-2 text-white/90">
            <MapPin className="h-4 w-4" />

            {recommendation.destination.country}
          </div>
        </div>
      </div>

      {/* Content */}

      <div className="space-y-6 p-6">
        <p className="leading-7 text-muted-foreground">
          {recommendation.generatedReason}
        </p>

        {/* Tags */}

        <div className="flex flex-wrap gap-2">
          {recommendation.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="rounded-full">
              {tag}
            </Badge>
          ))}
        </div>

        {/* Quick Info */}

        <div className="grid grid-cols-2 gap-3">
          <InfoCard
            icon={<CalendarDays className="h-4 w-4" />}
            label="Duration"
            value={`${recommendation.estimatedDuration} Days`}
          />

          <InfoCard
            icon={<Thermometer className="h-4 w-4" />}
            label="Weather"
            value={`${recommendation.weather.temperature}°`}
          />

          <InfoCard
            icon={<Sparkles className="h-4 w-4" />}
            label="AI Score"
            value={`${recommendation.aiConfidence}%`}
          />

          <InfoCard
            icon={<Coins className="h-4 w-4" />}
            label="Budget"
            value={recommendation.estimatedBudget.formatted}
          />
        </div>

        <Button asChild className="w-full rounded-full">
          <Link
            href={`/plan?destination=${encodeURIComponent(recommendation.destination.city)}`}
          >
            Start Planning
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </article>
  );
}

interface InfoCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function InfoCard({ icon, label, value }: InfoCardProps) {
  return (
    <div className="rounded-2xl bg-paper p-4">
      <div className="mb-2 text-ocean-600">{icon}</div>

      <div className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>

      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}
