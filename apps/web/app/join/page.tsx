import JoinPage from "@/features/group/join-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Join a trip",
  description: "You've been invited to a trip on Voyager.",
  // Private links: keep them out of search engines.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  // The page reads ?t= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <JoinPage />
    </Suspense>
  );
}
