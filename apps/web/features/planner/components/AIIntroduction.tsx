import { Sparkles } from "lucide-react";

import type { AIIntroduction as AIIntroductionType } from "../types";

interface AIIntroductionProps {
  ai: AIIntroductionType;
}

export function AIIntroduction({ ai }: AIIntroductionProps) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-28 text-center">
      <Sparkles className="mx-auto h-8 w-8 text-orange-500" />

      <h2 className="mt-8 text-5xl font-bold">{ai.title}</h2>

      <p className="mx-auto mt-10 max-w-3xl text-2xl font-light leading-[2.2] text-muted-foreground">
        {ai.message}
      </p>
    </section>
  );
}
