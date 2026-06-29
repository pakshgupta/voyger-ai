import { Brain } from "lucide-react";
import * as React from "react";

import { BaseCard } from "@/components/core/cards/BaseCard";
import { Progress } from "@/components/ui/progress";

interface AIInsightCardProps {
  title: string;

  description: string;

  confidence: number;

  children?: React.ReactNode;
}

export function AIInsightCard({
  title,

  description,

  confidence,

  children,
}: AIInsightCardProps) {
  return (
    <BaseCard variant="glass" padding="lg">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-white/20 p-3">
          <Brain className="h-6 w-6" />
        </div>

        <div>
          <h3 className="font-semibold">{title}</h3>

          <p className="text-sm opacity-80">{description}</p>
        </div>
      </div>

      <Progress className="mt-6" value={confidence} />

      <div className="mt-2 text-right text-sm">{confidence}% Confidence</div>

      {children}
    </BaseCard>
  );
}
