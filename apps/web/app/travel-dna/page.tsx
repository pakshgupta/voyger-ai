import TravelDNA from "@/components/TravelDNA";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Your Travel DNA — Voyager AI",
  description:
    "A Spotify-Wrapped-style portrait of how you love to travel — your rhythm, taste, and pace.",
};

export default function Page() {
  return <TravelDNA />;
}
