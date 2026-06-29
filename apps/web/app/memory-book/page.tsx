import type { Metadata } from "next";

import journal from "@/assets/journal-flatlay.jpg"; // adjust path if needed
import MemoryBookPage from "./memory-book";

export const metadata: Metadata = {
  title: "Memory book — Voyager AI",
  description:
    "Your premium digital scrapbook — postcards, pinned photos, handwritten notes, and AI-told stories.",
  openGraph: {
    title: "Memory book — Voyager AI",
    description:
      "Your premium digital scrapbook — postcards, pinned photos, handwritten notes, and AI-told stories.",
    images: [
      {
        url: journal.src,
      },
    ],
  },
};

export default function Page() {
  return <MemoryBookPage />;
}
