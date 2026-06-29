import DiscoverPage from "@/features/discover/discover-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Discover — Voyager AI",
  description: "Where to go next, based on the places you've loved before.",
};

export default function Page() {
  return <DiscoverPage />;
}
