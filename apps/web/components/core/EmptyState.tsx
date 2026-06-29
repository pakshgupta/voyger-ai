import { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;

  title: string;

  description: string;

  action?: ReactNode;
}

export function EmptyState({
  icon,

  title,

  description,

  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-[32px] border border-dashed bg-card px-6 text-center">
      {icon}

      <h2 className="mt-5 text-2xl font-bold">{title}</h2>

      <p className="mt-3 max-w-md text-muted-foreground">{description}</p>

      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}
