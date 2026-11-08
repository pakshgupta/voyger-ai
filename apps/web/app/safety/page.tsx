import SafetyPage from "@/features/safety/safety-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Help and safety",
  description:
    "Emergency numbers, help near where you stay, and what to do if something goes wrong.",
};

export default function Page() {
  // The page reads ?id= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <SafetyPage />
    </Suspense>
  );
}
