import { CheckCircle2 } from "lucide-react";

import type { Recommendation } from "../types";

interface RecommendationReasonsProps {
  recommendation: Recommendation;
}

export function RecommendationReasons({
  recommendation,
}: RecommendationReasonsProps) {
  return (
    <div className="rounded-[28px] bg-paper p-6 shadow-card">
      <div className="mb-5 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
        Why this recommendation
      </div>

      <div className="space-y-5">
        {recommendation.recommendationFactors.map((factor) => (
          <div key={factor.id} className="rounded-2xl bg-background p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />

                <div className="font-medium">{factor.title}</div>
              </div>

              <div className="text-sm font-semibold text-primary">
                {factor.score}%
              </div>
            </div>

            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {factor.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
