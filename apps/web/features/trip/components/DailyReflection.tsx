import { Smile, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";

import type { DailyReflection as DailyReflectionType } from "../types";

interface DailyReflectionProps {
  reflection: DailyReflectionType;
}

export function DailyReflection({ reflection }: DailyReflectionProps) {
  return (
    <Card className="rounded-[32px] bg-gradient-to-br from-primary via-blue-500 to-sky-400 p-10 text-white">
      <div className="flex items-center gap-3">
        <Smile className="h-6 w-6" />

        <h2 className="text-3xl font-bold">Daily Reflection</h2>
      </div>

      <h3 className="mt-8 text-2xl font-semibold">{reflection.title}</h3>

      <p className="mt-5 text-lg leading-9 text-white/90">
        {reflection.description}
      </p>

      <div className="mt-8 rounded-3xl bg-white/10 p-6">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Voyager AI
        </div>

        <p className="leading-8 text-white/90">{reflection.aiSummary}</p>
      </div>
    </Card>
  );
}
