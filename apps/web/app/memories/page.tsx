import type { Metadata } from "next";
import MemoriesPage from "./memory-page";

export const metadata: Metadata = {
  title: "Memories — Voyager AI",
  description:
    "A timeline of your favorite moments, journal entries, and the places that changed you.",
};

export default function Page() {
  return <MemoriesPage />;
}
