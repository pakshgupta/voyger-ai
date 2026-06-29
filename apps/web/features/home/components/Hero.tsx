import {
  ArrowRight,
  CalendarDays,
  CloudSun,
  Coins,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import type { Journey, UserGreeting } from "../types";

interface HeroProps {
  user: UserGreeting;
  journey: Journey;
}

export function Hero({ user, journey }: HeroProps) {
  return (
    <section className="grid gap-8 lg:grid-cols-[1.35fr_420px]">
      {/* Left */}

      <div className="flex flex-col justify-between rounded-[32px] bg-[#F8F5EF] p-8 shadow-sm ring-1 ring-black/5">
        <div>
          <Badge className="rounded-full bg-blue-100 px-3 py-1 text-blue-700 hover:bg-blue-100">
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            Voyager AI
          </Badge>

          <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-tight tracking-tight">
            {user.greeting},{" "}
            <span className="text-[#2563EB]">{user.firstName}</span>.
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
            Your next journey is quietly coming together. Flights are almost
            ready, weather looks pleasant, and Voyager has already found a few
            experiences that feel uniquely yours.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" className="rounded-full px-7">
              Continue Planning
            </Button>

            <Button
              size="lg"
              variant="outline"
              className="rounded-full"
              asChild
            >
              <Link href="/plan">
                Plan New Journey
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-4">
          <JourneyMetric
            icon={<CalendarDays className="h-5 w-5" />}
            value={`${journey.duration} Days`}
            label="Journey"
          />

          <JourneyMetric
            icon={<Users className="h-5 w-5" />}
            value={`${journey.travelers}`}
            label="Travelers"
          />

          <JourneyMetric
            icon={<CloudSun className="h-5 w-5" />}
            value={`${journey.weather.temperature}°`}
            label={journey.weather.condition}
          />

          <JourneyMetric
            icon={<Coins className="h-5 w-5" />}
            value={`${journey.budget.currency} ${journey.budget.total}`}
            label="Budget"
          />
        </div>
      </div>

      {/* Right */}

      <div className="overflow-hidden rounded-[32px] bg-white shadow-sm ring-1 ring-black/5">
        <div className="relative h-72 w-full">
          <Image
            src={journey.coverImage}
            alt={journey.title}
            fill
            className="object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <Badge className="mb-4 rounded-full bg-white/20 backdrop-blur">
              {journey.status}
            </Badge>

            <h2 className="text-3xl font-bold">{journey.title}</h2>

            <div className="mt-2 flex items-center gap-2 text-white/80">
              <MapPin className="h-4 w-4" />
              {journey.destination.city}, {journey.destination.country}
            </div>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-medium">Planning Progress</span>

              <span className="text-sm font-semibold text-[#2563EB]">
                {journey.planning.completion}%
              </span>
            </div>

            <Progress value={journey.planning.completion} />
          </div>

          <div className="rounded-2xl bg-[#F8F5EF] p-5">
            <div className="text-sm uppercase tracking-wide text-muted-foreground">
              Departure
            </div>

            <div className="mt-2 text-4xl font-bold">
              {journey.countdownDays}
            </div>

            <div className="text-muted-foreground">days remaining</div>
          </div>

          <div>
            <div className="mb-3 font-semibold">AI Planning Agents</div>

            <div className="flex flex-wrap gap-2">
              {journey.planning.completedAgents.map((agent) => (
                <Badge key={agent} variant="secondary" className="rounded-full">
                  ✓ {agent}
                </Badge>
              ))}

              {journey.planning.pendingAgents.map((agent) => (
                <Badge key={agent} variant="outline" className="rounded-full">
                  {agent}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface JourneyMetricProps {
  icon: React.ReactNode;
  value: string;
  label: string;
}

function JourneyMetric({ icon, value, label }: JourneyMetricProps) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
        {icon}
      </div>

      <div className="text-xl font-semibold">{value}</div>

      <div className="mt-1 text-sm text-muted-foreground">{label}</div>
    </div>
  );
}
