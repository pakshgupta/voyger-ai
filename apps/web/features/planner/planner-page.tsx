"use client";

import { useSearchParams } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { Skeleton } from "@/components/core/Skeleton";

import { BudgetGate } from "./components/BudgetGate";
import { HowItWorks } from "./components/HowItWorks";
import { PlanProblem, SavedCard } from "./components/Outcomes";
import { PlanReview } from "./components/PlanReview";
import { PlannerForm } from "./components/PlannerForm";
import {
  PlanningProgress,
  SavingProgress,
} from "./components/PlanningProgress";
import { useProfile } from "@/queries/profile";

import { usePlannerFlow } from "./hooks/usePlannerFlow";
import { defaultFormValues } from "./schema";

export default function PlannerPage() {
  const flow = usePlannerFlow();
  const { phase, form, run } = flow;

  // Links like /plan?destination=Kyoto pre-fill the form.
  const preset = useSearchParams().get("destination")?.trim().slice(0, 120);
  // New plans start from the traveler's home city and currency.
  const profile = useProfile().data;
  const defaults = {
    ...defaultFormValues,
    ...(profile?.homeCity && { origin: profile.homeCity }),
    ...(profile?.currency && { currency: profile.currency }),
  };
  const initial =
    form ??
    (preset || profile
      ? { ...defaults, ...(preset && { destination: preset }) }
      : null);

  const body = (() => {
    switch (phase) {
      case "restoring":
        return <Skeleton className="mx-auto h-64 max-w-xl rounded-3xl" />;

      case "planning":
        return (
          <PlanningProgress
            destination={form?.destination}
            stage={run?.stage}
            revising={(run?.generations ?? 0) > 0}
          />
        );

      case "budget":
        if (!run?.budgetWarning || !form) return null;

        return (
          <BudgetGate
            warning={run.budgetWarning}
            form={form}
            onChange={flow.changeAfterBudget}
            onPlanAnyway={flow.planAnyway}
          />
        );

      case "saving":
        return <SavingProgress />;

      case "review":
        if (!run?.plan || !form) return null;

        return (
          <PlanReview
            plan={run.plan}
            options={run.options}
            initialPicks={run.picks}
            revisionError={run.error}
            form={form}
            generations={run.generations}
            busy={false}
            onApprove={flow.approve}
            onRequestChanges={flow.requestChanges}
            onRebuild={flow.rebuild}
            onDiscard={flow.discard}
            onAdjust={(patch) => {
              flow.submit({ ...form, ...patch });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        );

      case "saved":
        return run?.result ? (
          <SavedCard trip={run.result} onPlanAnother={flow.reset} />
        ) : null;

      case "failed":
        return (
          <PlanProblem
            title="Voyager couldn't build a plan that fit"
            message="Here is what it ran into:"
            issues={run?.issues ?? []}
            onRetry={flow.retry}
            onEdit={flow.editDetails}
          />
        );

      case "error":
        return (
          <PlanProblem
            title="That didn't work"
            message={flow.errorMessage ?? undefined}
            onRetry={flow.retry}
            onEdit={flow.editDetails}
          />
        );

      case "form":
        return (
          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
            {/* Remounts once the profile arrives, so its defaults apply. */}
            <PlannerForm
              key={profile ? "profile" : "default"}
              initial={initial}
              onSubmit={flow.submit}
            />
            <HowItWorks />
          </div>
        );
    }
  })();

  const showIntro = phase === "form";

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-6 py-8 md:py-12 lg:px-10">
        {showIntro && (
          <header className="mb-8 max-w-2xl space-y-3 md:mb-10">
            <p className="eyebrow text-sunset-700">Plan with Voyager</p>
            <h1 className="heading-display">Where to next?</h1>
            <p className="lead">
              Tell Voyager the basics and it will draft a day-by-day plan for
              you to review.
            </p>
          </header>
        )}

        {body}
      </div>
    </AppShell>
  );
}
