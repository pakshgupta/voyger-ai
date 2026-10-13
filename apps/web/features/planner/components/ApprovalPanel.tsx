"use client";

import { Check, MessageSquareText, Undo2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { MAX_GENERATIONS } from "../types";

const IDEAS = [
  "A slower pace",
  "More food experiences",
  "Lower the cost",
  "More time outdoors",
  "Fewer early starts",
];

interface ApprovalPanelProps {
  generations: number;
  onApprove: () => void;
  onRequestChanges: (feedback: string) => void;
  onDiscard: () => void;
  /** An action is in flight (saving or discarding). */
  busy: boolean;
}

/**
 * The human-approval step. Saving is the only way a plan becomes a trip;
 * "ask for changes" re-plans within the server's revision limit.
 */
export function ApprovalPanel({
  generations,
  onApprove,
  onRequestChanges,
  onDiscard,
  busy,
}: ApprovalPanelProps) {
  const [asking, setAsking] = useState(false);
  const [feedback, setFeedback] = useState("");

  const revisionsLeft = Math.max(0, MAX_GENERATIONS - generations);
  const canRevise = revisionsLeft > 0;
  const trimmed = feedback.trim();

  const addIdea = (idea: string) =>
    setFeedback((current) =>
      current.trim() ? `${current.trim()}. ${idea}` : idea,
    );

  return (
    <section
      aria-label="Your decision"
      className="rounded-2xl border border-line bg-card p-5 shadow-card"
    >
      <h2 className="heading-3">Happy with this plan?</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Nothing is saved yet. Save it to your trips, or ask Voyager to change
        it.
      </p>

      <Button
        size="lg"
        className="mt-4 w-full"
        onClick={onApprove}
        disabled={busy}
      >
        <Check /> Save this trip
      </Button>

      {!asking ? (
        <Button
          variant="outline"
          className="mt-2 w-full"
          onClick={() => setAsking(true)}
          disabled={busy || !canRevise}
        >
          <MessageSquareText /> Ask for changes
        </Button>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed) onRequestChanges(trimmed);
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor="feedback" className="text-sm font-semibold">
              What should change?
            </label>
            <Textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={1000}
              placeholder="e.g. More food, fewer museums, and keep mornings relaxed."
              autoFocus
            />
          </div>

          <ul className="flex flex-wrap gap-1.5" aria-label="Ideas">
            {IDEAS.map((idea) => (
              <li key={idea}>
                <button
                  type="button"
                  onClick={() => addIdea(idea)}
                  className={cn(
                    "rounded-full border border-line-strong px-3 py-1 text-xs font-semibold text-ink-soft outline-none transition-colors",
                    "hover:bg-paper-deep hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  )}
                >
                  {idea}
                </button>
              </li>
            ))}
          </ul>

          <div className="flex gap-2">
            <Button type="submit" variant="accent" disabled={busy || !trimmed}>
              Revise the plan
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAsking(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      <p className="caption mt-3">
        {canRevise
          ? `${revisionsLeft} ${revisionsLeft === 1 ? "revision" : "revisions"} left for this plan.`
          : "You've used every revision. Save this plan, or start over."}
      </p>

      <Button
        variant="ghost"
        size="sm"
        className="mt-3 text-ink-soft"
        onClick={onDiscard}
        disabled={busy}
      >
        <Undo2 /> Discard and start over
      </Button>
    </section>
  );
}
