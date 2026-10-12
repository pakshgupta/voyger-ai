import MemoriesPage from "@/features/memories/memories-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Memories",
  description:
    "The moments, feelings and habits you want to remember, and reflections on your trips.",
};

export default function Page() {
  return <MemoriesPage />;
}
