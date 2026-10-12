import PlannerPage from "@/features/planner/planner-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Plan a trip",
  description:
    "Tell Voyager where and when. Review the day-by-day plan it drafts, and save it only when you're happy.",
};

export default function Page() {
  // The page reads ?destination= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <PlannerPage />
    </Suspense>
  );
}
