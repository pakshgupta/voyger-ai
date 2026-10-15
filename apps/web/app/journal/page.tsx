import JournalPage from "@/features/journal/journal-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Trip journal",
  description: "Your photos and notes from a trip, place by place.",
};

export default function Page() {
  // The page reads ?id= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <JournalPage />
    </Suspense>
  );
}
