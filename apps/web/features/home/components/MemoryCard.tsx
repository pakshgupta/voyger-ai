import Image from "next/image";
import Link from "next/link";

import { ArrowRight, BookOpen, Heart, MapPin, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { Memory } from "../types";

interface MemoryCardProps {
  memory: Memory;
}

export function MemoryCard({ memory }: MemoryCardProps) {
  return (
    <article className="group overflow-hidden rounded-[32px] bg-white shadow-sm ring-1 ring-black/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
      {/* Image */}

      <div className="relative h-80 overflow-hidden">
        <Image
          src={memory.image}
          alt={memory.tripTitle}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        <Badge className="absolute left-5 top-5 rounded-full bg-white/90 text-black">
          <BookOpen className="mr-2 h-3.5 w-3.5" />
          Travel Memory
        </Badge>

        <div className="absolute bottom-6 left-6 right-6 text-white">
          <h3 className="text-3xl font-bold">{memory.tripTitle}</h3>

          <div className="mt-2 flex items-center gap-2 text-white/80">
            <MapPin className="h-4 w-4" />

            {memory.location}
          </div>
        </div>
      </div>

      {/* Content */}

      <div className="space-y-6 p-7">
        <div>
          <div className="text-sm uppercase tracking-[0.18em] text-muted-foreground">
            {memory.date}
          </div>

          <p className="mt-3 text-lg leading-8">{memory.highlight}</p>
        </div>

        {/* AI Reflection */}

        <div className="rounded-3xl bg-[#F8F5EF] p-5">
          <div className="mb-3 flex items-center gap-2 font-semibold text-[#2563EB]">
            <Sparkles className="h-4 w-4" />
            Voyager Reflection
          </div>

          <p className="leading-7 text-muted-foreground italic">
            "{memory.aiReflection}"
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Heart className="h-5 w-5 text-rose-500" />
            {memory.likes} Favorite Moments
          </div>

          <Button asChild variant="ghost" className="rounded-full">
            <Link href={`/memories/${memory.id}`}>
              Read Story
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
