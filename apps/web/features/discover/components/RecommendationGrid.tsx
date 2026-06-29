import { SectionHeading } from "@/features/home/components/SectionHeading";
import type { Recommendation } from "../types";
import { RecommendationCard } from "./RecommendationCard";

interface RecommendationGridProps {
  recommendations: Recommendation[];
}

export function RecommendationGrid({
  recommendations,
}: RecommendationGridProps) {
  return (
    <section className="space-y-8">
      <SectionHeading
        badge="Inspired For You"
        title="More journeys you'll love."
        description="Every recommendation is personalized using your previous trips, travel style, preferred weather, budget, photography habits and places you've enjoyed the most."
      />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {recommendations.map((recommendation) => (
          <RecommendationCard
            key={recommendation.id}
            recommendation={recommendation}
          />
        ))}
      </div>
    </section>
  );
}
