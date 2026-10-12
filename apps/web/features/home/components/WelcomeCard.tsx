import { Compass, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

/**
 * First-run state: no upcoming trip. An invitation, not an empty box.
 * `hasTrips` softens the copy for someone who has traveled before.
 */
export function WelcomeCard({ hasTrips }: { hasTrips: boolean }) {
  return (
    <section className="bg-gradient-dawn relative overflow-hidden rounded-3xl border border-line p-8 sm:p-10 lg:p-12">
      <p className="eyebrow text-lagoon-700">
        {hasTrips ? "Nothing planned yet" : "Welcome to Voyager"}
      </p>

      <h2 className="heading-1 mt-3 max-w-2xl text-foreground">
        {hasTrips
          ? "Where would you like to go next?"
          : "Your first trip starts with a conversation."}
      </h2>

      <p className="lead mt-3 max-w-xl">
        Tell Voyager where and when. It will draft an itinerary you can review,
        change, and make your own before anything is saved.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg" variant="accent">
          <Link href={ROUTES.PLANNER}>
            <Sparkles /> Plan with Voyager
          </Link>
        </Button>

        <Button asChild size="lg" variant="outline">
          <Link href={ROUTES.DISCOVER}>
            <Compass /> Find inspiration
          </Link>
        </Button>
      </div>
    </section>
  );
}
