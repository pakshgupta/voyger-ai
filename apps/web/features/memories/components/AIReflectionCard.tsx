import { Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";

interface Props {
  reflection: string;
}

export function AIReflectionCard({ reflection }: Props) {
  return (
    <Card className="rounded-[32px] bg-gradient-to-br from-primary to-blue-400 p-8 text-white">
      <div className="flex items-center gap-3">
        <Sparkles className="h-6 w-6" />

        <h2 className="text-2xl font-bold">AI Reflection</h2>
      </div>

      <p className="mt-6 max-w-4xl text-lg leading-9 text-white/90">
        {reflection}
      </p>
    </Card>
  );
}
