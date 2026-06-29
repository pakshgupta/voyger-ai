import { cva, type VariantProps } from "class-variance-authority";
import { Sparkles } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const matchBadgeVariants = cva(
  "inline-flex items-center rounded-full border font-medium transition-colors",
  {
    variants: {
      size: {
        sm: "gap-1 px-2.5 py-1 text-xs",
        md: "gap-2 px-3 py-1.5 text-sm",
        lg: "gap-2 px-4 py-2 text-base",
      },

      tone: {
        default: "border-amber-200 bg-amber-50 text-amber-700",

        success: "border-green-200 bg-green-50 text-green-700",

        premium: "border-[#FBBF24]/30 bg-[#FBBF24]/15 text-[#B45309]",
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
  score: number;
}

export const MatchBadge = React.forwardRef<HTMLDivElement, MatchBadgeProps>(
  ({ score, size, tone, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          matchBadgeVariants({
            size,
            tone,
          }),
          className,
        )}
        {...props}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {score}% Match
      </div>
    );
  },
);

MatchBadge.displayName = "MatchBadge";
