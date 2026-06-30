import PlannerPage from "@/features/planner/planner-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plan a trip — Voyager AI",
  description:
    "Have a calm conversation with Voyager. Answer a few simple questions and watch your trip take shape.",
};

export default function Page() {
  return <PlannerPage />;
}
