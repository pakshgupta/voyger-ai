import { format, parseISO } from "date-fns";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { plural } from "@/features/home/lib/trips";

import type { PlanRunSummary, SavedTrip } from "../types";

export function SavedCard({
  trip,
  onPlanAnother,
}: {
  trip: SavedTrip;
  onPlanAnother: () => void;
}) {
  return (
    <div className="bg-gradient-dawn mx-auto max-w-xl rounded-2xl border border-line p-8 text-center sm:p-12">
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
        <Button asChild>
          <Link href={`${ROUTES.TRIP}?id=${trip.tripId}`}>Open your trip</Link>
        </Button>

        <Button variant="outline" onClick={onPlanAnother}>
          Plan another
        </Button>
      </div>
    </div>
  );
}

/**
 * A plan started in another tab or on another device and not finished. Each
 * one has used an AI plan, so it is offered before starting a new one.
 */
export function ContinueRunBanner({
  run,
  onContinue,
  onDismiss,
}: {
  run: PlanRunSummary;
  onContinue: () => void;
  onDismiss: () => void;
}) {
  const dates =
    run.startDate && run.endDate
      ? `${format(parseISO(run.startDate), "d MMM")} to ${format(parseISO(run.endDate), "d MMM")}`
      : null;

  return (
    <Alert title="You have a plan in progress" className="mb-6">
      <p>
        {run.destination}
        {dates && `, ${dates}`}.{" "}
        {run.running
          ? "Voyager is still working on it."
          : "Pick up where you left off, without using another plan."}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button size="sm" onClick={onContinue}>
          Continue planning
        </Button>
        <Button size="sm" variant="outline" onClick={onDismiss}>
          Discard it
        </Button>
      </div>
    </Alert>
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
