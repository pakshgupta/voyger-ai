"use client";

import { AppShell } from "@/components/app-shell";

import { OnboardingLayout } from "./components/OnboardingLayout";
import { ProgressBar } from "./components/ProgressBar";

import { AIWelcomeStep } from "./components/AIWelcomeStep";
import { DestinationStep } from "./components/DestinationStep";
import { DNALoaderStep } from "./components/DNALoaderStep";
import { GoalsStep } from "./components/GoalsStep";
import { NameStep } from "./components/NameStep";
import { PersonalityStep } from "./components/PersonalityStep";
import { RhythmStep } from "./components/RhythmStep";
import { useOnboardingStore } from "./store/onboarding";

const order = [
  "name",
  "personality",
  "rhythm",
  "destinations",
  "goals",
  "welcome",
  "loading",
] as const;

export default function OnboardingPage() {
  const step = useOnboardingStore((state) => state.step);

  return (
    <AppShell>
      <OnboardingLayout>
        <ProgressBar current={order.indexOf(step) + 1} total={order.length} />

        {step === "name" && <NameStep />}

        {step === "personality" && <PersonalityStep />}

        {step === "rhythm" && <RhythmStep />}

        {step === "destinations" && <DestinationStep />}

        {step === "goals" && <GoalsStep />}

        {step === "welcome" && <AIWelcomeStep />}

        {step === "loading" && <DNALoaderStep />}
      </OnboardingLayout>
    </AppShell>
  );
}
