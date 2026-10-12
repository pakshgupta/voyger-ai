import TripPage from "@/features/trip/trip-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Trip",
  description:
    "Your trip, day by day: activities, timing and notes from Voyager.",
};

export default function Page() {
  // The page reads ?id= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <TripPage />
    </Suspense>
  );
}
