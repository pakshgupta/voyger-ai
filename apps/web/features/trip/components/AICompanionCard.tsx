import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type { AIInsight } from "../types";

interface AICompanionCardProps {
  insight: AIInsight;
}

export function AICompanionCard({ insight }: AICompanionCardProps) {
  return (
    <Card className="rounded-[32px] border-0 bg-gradient-to-br from-primary via-blue-500 to-sky-400 p-10 text-white">
      <div className="flex items-center gap-3">
        <Sparkles className="h-6 w-6" />

        <h2 className="text-3xl font-bold">Voyager AI Companion</h2>
      </div>

      <h3 className="mt-8 text-2xl font-semibold">{insight.title}</h3>

      <p className="mt-5 max-w-3xl text-lg leading-9 text-white/90">
        {insight.message}
      </p>

      <Button size="lg" variant="secondary" className="mt-10 rounded-full">
        Chat with Voyager
        <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </Card>
  );
}
