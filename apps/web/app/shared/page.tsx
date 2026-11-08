import SharedTripPage from "@/features/safety/shared-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "A shared trip",
  description: "A trip plan shared with family through Voyager.",
  // Private links: keep them out of search engines.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  // The page reads ?t= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <SharedTripPage />
    </Suspense>
  );
}
