import HomePage from "@/features/home/home-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Home — Voyager AI",
  description:
    "Your upcoming trips, recent memories, and quiet recommendations from Voyager.",
};

export default function Page() {
  return <HomePage />;
}
