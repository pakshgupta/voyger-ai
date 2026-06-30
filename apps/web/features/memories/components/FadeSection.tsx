"use client";

import { ReactNode } from "react";

interface FadeSectionProps {
  children: ReactNode;
}

export function FadeSection({ children }: FadeSectionProps) {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      {children}
    </div>
  );
}
