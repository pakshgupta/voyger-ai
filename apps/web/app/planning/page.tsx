import Planning from "@/components/Planning";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Voyager is planning your trip",
  description:
    "Eight specialist agents quietly shape your itinerary — budget, flights, hotels, food, weather, routes, events, and packing.",
};

export default function Page() {
  return <Planning />;
}
