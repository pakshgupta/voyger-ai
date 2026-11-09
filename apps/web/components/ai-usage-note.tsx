"use client";

import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { useAiUsage } from "@/queries/usage";

/**
 * "2 of 3 free AI requests left": shown where a tap spends one. Nothing for
 * admins, or while the count loads.
 */
export function AiUsageNote({ className }: { className?: string }) {
  const usage = useAiUsage().data;
  if (!usage || usage.unlimited || typeof usage.remaining !== "number") {
    return null;
  }

  const out = usage.remaining === 0;

  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        out ? "font-semibold text-brick-700" : "text-ink-soft",
        className,
      )}
    >
      <Sparkles className="size-3.5 shrink-0" aria-hidden />
      {out
        ? "No free AI requests left"
        : `${usage.remaining} of ${usage.limit} free AI ${usage.remaining === 1 ? "request" : "requests"} left`}
    </p>
  );
}
