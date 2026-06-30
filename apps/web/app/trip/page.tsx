import TripPage from "@/features/trip/trip-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Today on Trip — Voyager AI",
  description:
    "Your live travel companion: today's plan, weather updates, route adjustments, and gentle reminders.",
};

export default function Page() {
  return <TripPage />;
}
