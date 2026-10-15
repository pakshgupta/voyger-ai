import TodayPage from "@/features/today/today-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Today",
  description:
    "Your day on the trip: what's on now, what's next, the weather and your reminders.",
};

export default function Page() {
  return <TodayPage />;
}
