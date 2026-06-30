"use client";

import { AppShell } from "@/components/app-shell";

import { AuthCard } from "./components/AuthCard";
import { AuthDivider } from "./components/AuthDivider";
import { AuthHero } from "./components/AuthHero";
import { LoginForm } from "./components/LoginForm";
import { OAuthButtons } from "./components/OAuthButtons";

export default function LoginPage() {
  return (
    <AppShell>
      <main className="mx-auto max-w-6xl px-6 py-24">
        <AuthHero />

        <AuthCard>
          <OAuthButtons />

          <AuthDivider />

          <LoginForm />
        </AuthCard>
      </main>
    </AppShell>
  );
}
