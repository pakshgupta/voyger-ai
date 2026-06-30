import OnboardingPage from "@/features/auth/onboarding-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Welcome to Voyager — Onboarding",
  description:
    "Meet Voyager, your AI travel companion. A short, gentle setup to personalize your journeys.",
};

export default function Page() {
  return <OnboardingPage />;
}
