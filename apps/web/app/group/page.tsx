import GroupPage from "@/features/group/group-page";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Travelling together",
  description: "Who's going, shared costs and group polls for a trip.",
};

export default function Page() {
  // The page reads ?id= on the client, which needs a Suspense boundary.
  return (
    <Suspense>
      <GroupPage />
    </Suspense>
  );
}
