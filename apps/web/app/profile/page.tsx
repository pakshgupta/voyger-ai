import Profile from "@/components/Profile";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profile — Voyager AI",
  description:
    "Your travel achievements, countries visited, saved places and passport-style badges.",
};

export default function Page() {
  return <Profile />;
}
