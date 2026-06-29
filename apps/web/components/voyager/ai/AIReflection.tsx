import { Sparkles } from "lucide-react";
import * as React from "react";

import { BaseCard } from "@/components/core/cards/BaseCard";
import { cn } from "@/lib/utils";

interface AIReflectionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function AIReflection({
  children,
  className,
  ...props
}: AIReflectionProps) {
  return (
    <BaseCard
      variant="paper"
      className={cn("bg-[#F8F5EF]", className)}
      {...props}
    >
      <div className="flex items-center gap-2 text-primary">
        <Sparkles className="h-4 w-4" />

        <span className="font-semibold">Voyager Reflection</span>
      </div>

      <p className="mt-4 italic leading-8 text-muted-foreground">
        "{children}"
      </p>
    </BaseCard>
  );
}
