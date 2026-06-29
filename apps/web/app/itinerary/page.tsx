import lisbon from "@/assets/memory-lisbon.jpg";
import Itinerary from "@/components/Itinerary";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lisbon itinerary — Voyager AI",
  description:
    "Your day-by-day Lisbon itinerary with maps, weather, reservations and budget.",
  openGraph: {
    title: "Lisbon, May 4–15",
    description:
      "Your day-by-day Lisbon itinerary with maps, weather, reservations and budget.",
    images: [
      {
        url: lisbon.src,
      },
    ],
  },
};

export default function Page() {
  return <Itinerary />;
}
