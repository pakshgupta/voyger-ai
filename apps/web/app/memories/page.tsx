import MemoriesPage from "@/features/memories/memories-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Memories",
  description:
    "The moments, feelings and habits you want to remember, and reflections on your trips.",
};

export default function Page() {
  // The page reads ?reflect= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <MemoriesPage />
    </Suspense>
  );
}
