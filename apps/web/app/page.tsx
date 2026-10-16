import Welcome from "@/components/Welcome";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Voyager · Plan the trip you can actually take",
  description:
    "Voyager drafts a day-by-day plan from real hotels, restaurants and weather, checks it against your budget, and waits for your approval before anything is saved.",
  openGraph: {
    title: "Voyager",
    description: "Plan the trip you can actually take.",
  },
};

export default function Page() {
  return <Welcome />;
}
