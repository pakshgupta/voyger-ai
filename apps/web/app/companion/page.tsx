import CompanionPage from "@/features/companion/companion-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Companion",
  description:
    "Ask Voyager about your trips, places and plans. It remembers your conversations and what you like.",
};

export default function Page() {
  // The page reads ?c= and ?trip= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <CompanionPage />
    </Suspense>
  );
}
