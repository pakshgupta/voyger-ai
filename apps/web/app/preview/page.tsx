import PreviewPage from "@/features/preview/preview-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "A first look at your trip",
  description:
    "How you'd get there, a rough read of your budget, and what Voyager does with the trip from here.",
};

export default function Page() {
  // The page reads its query on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <PreviewPage />
    </Suspense>
  );
}
