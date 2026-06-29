import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;

  description?: string;

  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",

  description = "We couldn't load this page.",

  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-[32px] border bg-card p-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
        <AlertTriangle className="h-8 w-8 text-red-500" />
      </div>

      <h2 className="mt-6 text-2xl font-bold">{title}</h2>

      <p className="mt-3 max-w-md text-muted-foreground">{description}</p>

      {onRetry && (
        <Button onClick={onRetry} className="mt-6 rounded-full">
          Try Again
        </Button>
      )}
    </div>
  );
}
