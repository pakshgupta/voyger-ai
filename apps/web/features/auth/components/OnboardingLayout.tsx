import { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export function OnboardingLayout({ children }: Props) {
  return <div className="mx-auto max-w-4xl px-6 py-24">{children}</div>;
}
