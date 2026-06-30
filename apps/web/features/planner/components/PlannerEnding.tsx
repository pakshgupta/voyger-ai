import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { PlannerEnding as PlannerEndingData } from "../types";

interface Props {
  ending: PlannerEndingData;
}

export function PlannerEnding({ ending }: Props) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-40 text-center">
      <div className="text-[120px] font-black text-[#D97A54]">
        {ending.happinessScore}%
      </div>

      <h2 className="mt-10 text-6xl font-bold">{ending.title}</h2>

      <p className="mx-auto mt-10 max-w-3xl text-2xl leading-[2] text-muted-foreground">
        {ending.description}
      </p>

      <Button size="lg" className="mt-16 rounded-full px-10">
        {ending.cta}

        <ArrowRight className="ml-3 h-5 w-5" />
      </Button>
    </section>
  );
}
