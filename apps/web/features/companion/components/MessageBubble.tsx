import { format } from "date-fns";
import { RotateCcw, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { RichText } from "./RichText";

interface MessageBubbleProps {
  role: "user" | "assistant";
  content: string;
  /** ISO time, shown on hover/focus for saved messages. */
  createdAt?: string;
  status?: "sending" | "failed";
  error?: string;
  onRetry?: () => void;
}

export function MessageBubble({
  role,
  content,
  createdAt,
  status,
  error,
  onRetry,
}: MessageBubbleProps) {
  const mine = role === "user";

  return (
    <div className={cn("flex gap-3", mine && "flex-row-reverse")}>
      {!mine && (
        <span
          aria-hidden
          className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-sunset-50 text-sunset-700"
        >
          <Sparkles className="size-4" />
        </span>
      )}

      <div className={cn("flex max-w-[85%] flex-col", mine && "items-end")}>
        <p className="sr-only">{mine ? "You said:" : "Voyager said:"}</p>

        <div
          title={createdAt ? format(new Date(createdAt), "d MMM, HH:mm") : undefined}
          className={cn(
            "rounded-2xl px-4 py-3 text-[0.9375rem] leading-relaxed",
            mine
              ? "rounded-br-md bg-ocean-700 text-white"
              : "rounded-bl-md border border-line bg-card text-foreground shadow-soft",
            status === "sending" && "opacity-70",
            status === "failed" && "ring-2 ring-brick-600/40",
          )}
        >
          {mine ? (
            <p className="whitespace-pre-line">{content}</p>
          ) : (
            <RichText text={content} />
          )}
        </div>

        {status === "failed" && (
          <div
            role="alert"
            className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-brick-700"
          >
            <span>{error ?? "That message didn't send."}</span>
            {onRetry && (
              <Button
                variant="ghost"
                size="xs"
                onClick={onRetry}
                className="text-brick-700 hover:bg-brick-50"
              >
                <RotateCcw /> Try again
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Shown while Voyager is working on a reply. */
export function TypingBubble() {
  return (
    <div role="status" className="flex gap-3">
      <span
        aria-hidden
        className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-sunset-50 text-sunset-700"
      >
        <Sparkles className="size-4 animate-pulse-soft motion-reduce:animate-none" />
      </span>

      <div className="rounded-2xl rounded-bl-md border border-line bg-card px-4 py-3.5 shadow-soft">
        <span className="sr-only">Voyager is thinking</span>
        <span aria-hidden className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="size-2 animate-pulse-soft rounded-full bg-ink-mute motion-reduce:animate-none"
              style={{ animationDelay: `${i * 200}ms` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
