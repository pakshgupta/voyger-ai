"use client";

import { useSearchParams } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { Skeleton } from "@/components/core/Skeleton";

import { BudgetGate } from "./components/BudgetGate";
import {
  ContinueRunBanner,
  PlanProblem,
  SavedCard,
} from "./components/Outcomes";
import { PlanReview } from "./components/PlanReview";
import { PlannerForm } from "./components/PlannerForm";
import { StayStep } from "./components/StayStep";
import { StepHeader } from "./components/StepHeader";
import { TravelStep } from "./components/TravelStep";
import {
  PlanningProgress,
  SavingProgress,
} from "./components/PlanningProgress";
import { useProfile } from "@/queries/profile";

import { usePlannerFlow } from "./hooks/usePlannerFlow";
import { presetFromQuery } from "./lib/preset";
import { defaultFormValues } from "./schema";

export default function PlannerPage() {
  const flow = usePlannerFlow();
  const { phase, form, run } = flow;

  // Links like /plan?destination=Kyoto (and the landing page's trip starter)
  // pre-fill the form.
  const preset = presetFromQuery(useSearchParams());
  // New plans start from the traveler's home city and currency.
  const profile = useProfile().data;
  const defaults = {
    ...defaultFormValues,
    ...(profile?.homeCity && { origin: profile.homeCity }),
    ...(profile?.currency && { currency: profile.currency }),
  };
  const initial =
    form ??
    (preset || profile ? { ...defaults, ...preset } : null);

  const body = (() => {
    switch (phase) {
      case "restoring":
        return <Skeleton className="mx-auto h-64 max-w-xl rounded-2xl" />;

      case "planning":
        return (
          <>
            {/* Once the steps are done, drafting is step 3. */}
            {run && run.stage !== "finding_options" && form && (
              <div className="mx-auto max-w-2xl">
                <StepHeader step={2} currency={form.currency} budget={null} />
              </div>
            )}
            <PlanningProgress
              destination={form?.destination}
              stage={run?.stage}
              revising={(run?.generations ?? 0) > 0}
            />
          </>
        );

      case "travel":
        if (!run?.travelStep || !form) return null;

        return (
          <TravelStep
            key={run.runId}
            step={run.travelStep}
            form={form}
            busy={flow.answering}
            onChoose={flow.chooseTravel}
            onLeave={flow.leaveStep}
          />
        );

      case "stay":
        if (!run?.stayStep || !form) return null;

        return (
          <StayStep
            key={run.runId}
            step={run.stayStep}
            form={form}
            busy={flow.answering}
            onChoose={flow.chooseStay}
            onLeave={flow.leaveStep}
          />
        );

      case "budget":
        if (!run?.feasibility || !form) return null;

        return (
          <BudgetGate
            feasibility={run.feasibility}
            travel={run.options?.travel}
            form={form}
            busy={flow.answering}
            onChange={flow.leaveStep}
            onSwitchTravel={flow.chooseTravel}
          />
        );

      case "saving":
        return <SavingProgress />;

      case "review":
        if (!run?.plan || !form) return null;

        return (
          <>
            <StepHeader step={3} currency={form.currency} budget={null} />
            <PlanReview
              plan={run.plan}
              options={run.options}
              initialPicks={run.picks}
              travelId={run.travelId}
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
          </>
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
          <div className="mx-auto max-w-4xl">
            {flow.resumable && (
              <ContinueRunBanner
                run={flow.resumable}
                onContinue={flow.continueRun}
                onDismiss={flow.dismissResumable}
              />
            )}
            {/* Remounts once the profile arrives, so its defaults apply. */}
            <PlannerForm
              key={profile ? "profile" : "default"}
              initial={initial}
              onSubmit={flow.submit}
            />
          </div>
        );
    }
  })();

  const showIntro = phase === "form";

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-6 py-8 md:py-12 lg:px-10">
        {showIntro && (
          <header className="mx-auto mb-6 max-w-4xl space-y-2 md:mb-8">
            <h1 className="heading-display">Where to next?</h1>
            <p className="lead">
              Five answers. Then pick how to get there and where to stay, with
              your budget in view, before Voyager plans the days.
            </p>
          </header>
        )}

        {body}
      </div>
    </AppShell>
  );
}
