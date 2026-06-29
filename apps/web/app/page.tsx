import Welcome from "@/components/Welcome";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Voyager AI — Your AI Travel Companion",
  description:
    "Plan beautifully, travel calmly, remember forever. Meet Voyager — the AI companion that turns every trip into a story.",
  openGraph: {
    title: "Voyager AI",
    description: "Plan beautifully, travel calmly, remember forever.",
  },
};

export default function Page() {
  return <Welcome />;
}
