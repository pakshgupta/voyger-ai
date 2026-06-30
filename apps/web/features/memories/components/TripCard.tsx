import {
  ArrowRight,
  CalendarDays,
  Heart,
  Images,
  MapPin,
  Sparkles,
} from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import Link from "next/link";
import type { TripCard as Trip } from "../types";

interface TripCardProps {
  trip: Trip;
}

export function TripCard({ trip }: TripCardProps) {
  return (
    <article className="group overflow-hidden rounded-[32px] border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-64 overflow-hidden">
        <Image
          src={trip.coverImage}
          alt={trip.title}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {trip.favorite && (
          <div className="absolute right-5 top-5 rounded-full bg-white/20 p-2 backdrop-blur">
            <Heart className="h-4 w-4 fill-red-500 text-red-500" />
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <Badge className="mb-3 rounded-full bg-white/20 hover:bg-white/20">
            {trip.mood}
          </Badge>

          <h3 className="text-3xl font-bold">{trip.title}</h3>

          <div className="mt-2 flex items-center gap-2 text-white/90">
            <MapPin className="h-4 w-4" />
            {trip.city}, {trip.country}
          </div>
        </div>
      </div>

      <div className="space-y-5 p-6">
        <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4" />
            {trip.startDate} — {trip.endDate}
          </div>

          <div className="flex items-center gap-2">
            <Images className="h-4 w-4" />
            {trip.memoryCount} memories
          </div>
        </div>

        <p className="leading-7 text-muted-foreground">{trip.summary}</p>

        <div className="rounded-2xl bg-primary/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-primary">
            <Sparkles className="h-4 w-4" />

            <span className="text-sm font-semibold">AI Reflection</span>
          </div>

          <p className="text-sm leading-6 text-muted-foreground">
            {trip.aiSummary}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {trip.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="rounded-full">
              {tag}
            </Badge>
          ))}
        </div>

        <Button asChild className="w-full rounded-full">
          <Link href={`/memories/${trip.id}`}>
            Open Memory Book
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
