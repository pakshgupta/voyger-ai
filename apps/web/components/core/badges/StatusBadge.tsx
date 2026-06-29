import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const statusVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
  {
    variants: {
      status: {
        planning: "bg-blue-100 text-blue-700",

        upcoming: "bg-violet-100 text-violet-700",

        traveling: "bg-green-100 text-green-700",

        completed: "bg-slate-100 text-slate-700",

        cancelled: "bg-red-100 text-red-700",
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

export const StatusBadge = React.forwardRef<HTMLDivElement, StatusBadgeProps>(
  ({ status, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          statusVariants({
            status,
          }),
          className,
        )}
        {...props}
      >
        {status}
      </div>
    );
  },
);

StatusBadge.displayName = "StatusBadge";
