import { Lightbulb } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { TravelTip } from "../types";

interface Props {
  tip: TravelTip;
}

export function TravelTipCard({ tip }: Props) {
  return (
    <Card className="rounded-[28px] p-6">
      <div className="flex items-center gap-3">
        <Lightbulb className="h-6 w-6 text-primary" />

        <h3 className="text-xl font-bold">{tip.title}</h3>
      </div>

      <p className="mt-4 leading-7 text-muted-foreground">{tip.description}</p>
    </Card>
  );
}
