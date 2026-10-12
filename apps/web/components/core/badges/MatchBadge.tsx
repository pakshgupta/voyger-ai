import { cva, type VariantProps } from "class-variance-authority";
import { Sparkles } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const matchBadgeVariants = cva(
  "inline-flex items-center rounded-full font-semibold transition-colors",
  {
    variants: {
      size: {
        sm: "gap-1 px-2.5 py-1 text-xs",
        md: "gap-1.5 px-3 py-1.5 text-sm",
        lg: "gap-2 px-4 py-2 text-base",
      },

      tone: {
        default: "bg-ocean-50 text-ocean-800",

        success: "bg-moss-50 text-moss-700",

        premium: "bg-gold-100 text-gold-foreground",
      },
    },

    defaultVariants: {
      size: "md",
      tone: "premium",
    },
  },
);

export interface MatchBadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof matchBadgeVariants> {
  /** 0-100 */
  score: number;
}

/** How well something fits this traveler. */
export function MatchBadge({
  score,
  size,
  tone,
  className,
  ...props
}: MatchBadgeProps) {
  return (
    <div
      className={cn(matchBadgeVariants({ size, tone }), className)}
      {...props}
    >
      <Sparkles className="size-3.5" aria-hidden />
      {score}% match
    </div>
  );
}
