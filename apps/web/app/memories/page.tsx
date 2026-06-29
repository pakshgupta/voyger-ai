import MemoryPage from "@/features/memories";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Memories — Voyager AI",
  description:
    "A timeline of your favorite moments, journal entries, and the places that changed you.",
};

export default function Page() {
  return <MemoryPage />;
}
