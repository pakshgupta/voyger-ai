import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const statusVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
  {
    variants: {
      status: {
        planning: "bg-ocean-50 text-ocean-800",

        upcoming: "bg-gold-100 text-gold-foreground",

        traveling: "bg-moss-50 text-moss-700",

        completed: "bg-paper-deep text-ink-soft",

        /** The dates are over, but the trip was never marked done. */
        past: "bg-paper-deep text-ink-mute",

        cancelled: "bg-brick-50 text-brick-700",
      },
    },

    defaultVariants: {
      status: "planning",
    },
  },
);

interface StatusBadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof statusVariants> {}

/** Trip lifecycle state. The text label carries the meaning; color supports it. */
export function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  return (
    <div className={cn(statusVariants({ status }), className)} {...props}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {status}
    </div>
  );
}
