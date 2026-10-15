import JourneyPage from "@/features/journal/journey-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Your journey",
  description: "Your trip replayed on the map, place by place, with your photos.",
};

export default function Page() {
  // The page reads ?id= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <JourneyPage />
    </Suspense>
  );
}
