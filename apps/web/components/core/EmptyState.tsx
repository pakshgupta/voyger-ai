import { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: ReactNode;

  title: string;

  description: string;

  action?: ReactNode;

  className?: string;
}

/**
 * Nothing here yet. Say what will live here and offer the next step; an empty
 * state is an invitation, not an error.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card/60 px-6 py-16 text-center",
        className,
      )}
    >
      {icon && (
        <div className="grid size-14 place-items-center rounded-2xl bg-sunset-50 text-sunset-700 [&_svg]:size-6">
          {icon}
        </div>
      )}

      <h2 className="heading-3 mt-5 text-foreground">{title}</h2>

      <p className="mt-2 max-w-md text-ink-soft">{description}</p>

      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
