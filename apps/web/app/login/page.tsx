import LoginPage from "@/features/auth/login-page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Voyager to pick up your trips, memories and Travel DNA.",
};

export default function Page() {
  return <LoginPage />;
}
