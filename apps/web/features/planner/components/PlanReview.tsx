"use client";

import { CalendarDays, MapPin, Users, Wallet } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { formatDateRange } from "@/features/home/lib/trips";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { PlannerNotesView } from "@/features/trip/components/TripSidebar";
import { MAX_GENERATIONS, type Plan } from "../types";
import type { PlannerFormValues } from "../schema";

import { ApprovalPanel } from "./ApprovalPanel";
import { PlanPreview } from "./PlanPreview";

interface PlanReviewProps {
  plan: Plan;
  form: PlannerFormValues;
  generations: number;
  busy: boolean;
  onApprove: () => void;
  onRequestChanges: (feedback: string) => void;
  onDiscard: () => void;
}

export function PlanReview({
  plan,
  form,
  generations,
  busy,
  onApprove,
  onRequestChanges,
  onDiscard,
}: PlanReviewProps) {
  const notes = [
    { title: "Travel tips", items: plan.travelTips },
    { title: "Packing highlights", items: plan.packingHighlights },
  ].filter((section) => section.items.length > 0);

  return (
    <div className="space-y-8">
      <Alert variant="info" title="This is a draft">
        Look it over. Nothing is saved until you choose &ldquo;Save this
        trip&rdquo;.
      </Alert>

      <header className="space-y-4">
        <p className="eyebrow text-sunset-700">
          Draft {generations} of {MAX_GENERATIONS} · by Voyager
        </p>

        <h1 className="heading-1 max-w-3xl">{plan.tripTitle}</h1>

        <p className="lead max-w-2xl">{plan.summary}</p>

        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
          <li className="flex items-center gap-2">
            <MapPin className="size-4 text-sunset-700" aria-hidden />
            {plan.destination}
          </li>
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 text-ocean-600" aria-hidden />
            {formatDateRange(form.startDate, form.endDate)}
          </li>
          <li className="flex items-center gap-2">
            <Users className="size-4 text-lagoon-600" aria-hidden />
            {form.travelers} {form.travelers === 1 ? "traveler" : "travelers"}
          </li>
          {plan.estimatedBudget ? (
            <li className="flex items-center gap-2">
              <Wallet className="size-4 text-gold-700" aria-hidden />
              About {formatMoney(plan.estimatedBudget, form.currency)} estimated
              {form.budget && ` of your ${formatMoney(Number(form.budget), form.currency)}`}
            </li>
          ) : null}
        </ul>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <PlanPreview
          plan={plan}
          startDate={form.startDate}
          currency={form.currency}
        />

        <aside className="space-y-4 lg:sticky lg:top-24">
          <ApprovalPanel
            generations={generations}
            busy={busy}
            onApprove={onApprove}
            onRequestChanges={onRequestChanges}
            onDiscard={onDiscard}
          />
          <PlannerNotesView sections={notes} />
        </aside>
      </div>
    </div>
  );
}
