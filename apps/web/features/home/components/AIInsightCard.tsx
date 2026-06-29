import { ArrowRight, Brain, ShieldCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import type { AIInsight as AIInsightType } from "../types";

interface AIInsightProps {
  insight: AIInsightType;
}

export function AIInsight({ insight }: AIInsightProps) {
  return (
    <Card className="overflow-hidden rounded-[30px] border-0 bg-gradient-to-br from-blue-600 via-blue-500 to-sky-400 text-white shadow-xl">
      <div className="grid gap-8 p-8 lg:grid-cols-[1.7fr_340px]">
        {/* Left */}

        <div>
          <div className="inline-flex items-center rounded-full bg-white/15 px-4 py-2 text-sm backdrop-blur">
            <Sparkles className="mr-2 h-4 w-4" />A note from Voyager
          </div>

          <h2 className="mt-6 text-4xl font-bold leading-tight">
            Everything for your next journey
            <br />
            is quietly coming together.
          </h2>

          <p className="mt-5 max-w-2xl text-base leading-8 text-blue-50">
            {insight.summary}
          </p>

          <Button size="lg" variant="secondary" className="mt-8 rounded-full">
            View Full Plan
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>

        {/* Right */}

        <div className="rounded-[28px] bg-white/15 p-6 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/20 p-3">
              <Brain className="h-6 w-6" />
            </div>

            <div>
              <div className="font-semibold">AI Confidence</div>

              <div className="text-sm text-blue-100">
                Current planning quality
              </div>
            </div>
          </div>

          <Progress value={insight.confidence} className="mt-6" />

          <div className="mt-2 text-right text-sm">{insight.confidence}%</div>

          <div className="mt-8 space-y-4">
            <InfoRow
              label="Personal recommendations"
              value={insight.recommendationCount}
            />

            <InfoRow label="Travel alerts" value={insight.alertCount} />

            <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
              <ShieldCheck className="h-5 w-5" />

              <div>
                <div className="font-medium">Everything looks good</div>

                <div className="text-sm text-blue-100">
                  No urgent actions needed.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

interface InfoRowProps {
  label: string;
  value: number;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3">
      <span className="text-blue-100">{label}</span>

      <span className="text-xl font-semibold">{value}</span>
    </div>
  );
}
