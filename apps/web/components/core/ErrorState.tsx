import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;

  description?: string;

  onRetry?: () => void;

  className?: string;
}

/** Something failed. Be specific, be calm, and offer a way forward. */
export function ErrorState({
  title = "We couldn't load this",

  description = "Check your connection and try again. If it keeps happening, it's on our side and we're on it.",

  onRetry,

  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-line bg-card px-6 py-16 text-center shadow-card",
        className,
      )}
    >
      <div className="grid size-14 place-items-center rounded-2xl bg-brick-50 text-brick-700">
        <AlertTriangle className="size-6" aria-hidden />
      </div>

      <h2 className="heading-3 mt-5 text-foreground">{title}</h2>

      <p className="mt-2 max-w-md text-ink-soft">{description}</p>

      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="mt-6">
          Try again
        </Button>
      )}
    </div>
  );
}
