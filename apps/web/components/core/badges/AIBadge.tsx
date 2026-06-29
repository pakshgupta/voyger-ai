import { Bot } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

interface AIBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const AIBadge = React.forwardRef<HTMLDivElement, AIBadgeProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "inline-flex items-center gap-2 rounded-full",
          "bg-primary/10",
          "px-4 py-2",
          "text-sm font-medium text-primary",
          className,
        )}
        {...props}
      >
        <Bot className="h-4 w-4" />

        {children}
      </div>
    );
  },
);

AIBadge.displayName = "AIBadge";
