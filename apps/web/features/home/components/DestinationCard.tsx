import Image from "next/image";
import Link from "next/link";

import { ArrowRight, Calendar, Heart, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { InspirationDestination } from "../types";

interface DestinationCardProps {
  destination: InspirationDestination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  return (
    <div className="group overflow-hidden rounded-[30px] bg-white shadow-sm ring-1 ring-black/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
      <div className="relative h-72 overflow-hidden">
        <Image
          src={destination.image}
          alt={destination.city}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-110"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

        <Badge className="absolute left-5 top-5 rounded-full bg-white/90 px-3 py-1 text-black backdrop-blur">
          <Sparkles className="mr-1 h-3 w-3" />
          {destination.match}% Match
        </Badge>

        <div className="absolute bottom-5 left-5 right-5 text-white">
          <h3 className="text-3xl font-bold">{destination.city}</h3>

          <p className="text-white/80">{destination.country}</p>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <p className="leading-7 text-muted-foreground">{destination.reason}</p>

        <div className="grid grid-cols-2 gap-4">
          <InfoCard
            icon={<Calendar className="h-4 w-4" />}
            label="Best Season"
            value={destination.bestSeason}
          />

          <InfoCard
            icon={<Heart className="h-4 w-4" />}
            label="Estimated Budget"
            value={destination.estimatedBudget}
          />
        </div>

        <Button asChild className="w-full rounded-full">
          <Link href={`/plan?destination=${destination.city}`}>
            Explore Destination
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-[#F8F5EF] p-4">
      <div className="mb-2 flex items-center gap-2 text-blue-600">{icon}</div>

      <div className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>

      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}
