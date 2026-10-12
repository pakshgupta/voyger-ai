import SignupPage from "@/features/auth/signup-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create a Voyager account and let your AI travel companion learn how you like to travel.",
};

export default function Page() {
  return <SignupPage />;
}
