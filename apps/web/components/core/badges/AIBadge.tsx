import { Sparkles } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

interface AIBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/** Marks content that Voyager's AI produced or suggested. */
export function AIBadge({ className, children, ...props }: AIBadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-sunset-50 px-3 py-1.5",
        "text-sm font-semibold text-sunset-700",
        className,
      )}
      {...props}
    >
      <Sparkles className="size-4" aria-hidden />

      {children}
    </div>
  );
}
