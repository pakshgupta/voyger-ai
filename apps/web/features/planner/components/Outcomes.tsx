import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { plural } from "@/features/home/lib/trips";

import type { SavedTrip } from "../types";

export function SavedCard({
  trip,
  onPlanAnother,
}: {
  trip: SavedTrip;
  onPlanAnother: () => void;
}) {
  return (
    <div className="bg-gradient-dawn mx-auto max-w-xl rounded-3xl border border-line p-8 text-center sm:p-12">
      <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-lagoon-50 text-lagoon-700">
        <CheckCircle2 className="size-8" aria-hidden />
      </div>

      <h2 className="heading-2 mt-6">Your trip is saved</h2>

      <p className="mt-2 text-ink-soft">
        {plural(trip.totalDays, "day")} and{" "}
        {plural(trip.totalActivities, "activity", "activities")}, ready whenever
        you are.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href={`${ROUTES.TRIP}?id=${trip.tripId}`}>Open your trip</Link>
        </Button>

        <Button variant="outline" size="lg" onClick={onPlanAnother}>
          Plan another
        </Button>
      </div>
    </div>
  );
}

/** The planner could not produce a plan that fit, or a request failed. */
export function PlanProblem({
  title,
  message,
  issues = [],
  onRetry,
  onEdit,
}: {
  title: string;
  message?: string;
  issues?: string[];
  onRetry: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Alert variant="danger" title={title}>
        {message}
        {issues.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
      </Alert>

      <div className="flex flex-wrap gap-3">
        <Button onClick={onRetry}>Try again</Button>

        <Button variant="outline" onClick={onEdit}>
          Edit my details
        </Button>
      </div>
    </div>
  );
}
