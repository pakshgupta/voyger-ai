"use client";

import {
  BatteryLow,
  Check,
  CloudRain,
  EyeOff,
  Hourglass,
  Plus,
  Scissors,
  Sparkles,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { durationLabel } from "@/features/trip/lib/day-layout";
import { aiLimitMessage } from "@/lib/ai-limit";
import { cn } from "@/lib/utils";
import { useAcceptRethink, useRethinkDay } from "@/queries/today";

import type { RethinkProposal } from "../types";

const REASONS = [
  { id: "tired", label: "I'm tired", Icon: BatteryLow },
  { id: "rain", label: "It's raining", Icon: CloudRain },
  { id: "late", label: "Running behind", Icon: Hourglass },
  { id: "more", label: "Up for more", Icon: Zap },
] as const;

const ACTION = {
  keep: { label: "Keep", Icon: Check, tone: "text-moss-700 bg-moss-50" },
  skip: { label: "Skip", Icon: EyeOff, tone: "text-ink-soft bg-paper-deep" },
  shorten: { label: "Shorter", Icon: Scissors, tone: "text-ocean-800 bg-ocean-50" },
} as const;

function Proposal({ proposal }: { proposal: RethinkProposal }) {
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-sunset-50 p-4 text-[0.9375rem] leading-relaxed text-foreground">
        <Sparkles className="mr-1.5 inline size-4 text-sunset-700" aria-hidden />
        {proposal.summary}
      </p>

      <ul className="space-y-2">
        {proposal.changes.map((change, i) => {
          const look = ACTION[change.action];

          return (
            <motion.li
              key={change.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 rounded-xl border border-line bg-card p-3"
            >
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                  look.tone,
                )}
              >
                <look.Icon className="size-3.5" aria-hidden />
                {change.action === "shorten" && change.duration
                  ? durationLabel(change.duration)
                  : look.label}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block font-semibold",
                    change.action === "skip" && "line-through decoration-ink-mute",
                  )}
                >
                  {change.title}
                </span>
                {change.why && (
                  <span className="block text-sm text-ink-soft">{change.why}</span>
                )}
              </span>
            </motion.li>
          );
        })}

        {proposal.additions.map((addition, i) => (
          <motion.li
            key={addition.title}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: (proposal.changes.length + i) * 0.05 }}
            className="flex items-start gap-3 rounded-xl border border-sunset-200 bg-sunset-50/50 p-3"
          >
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sunset-100 px-2 py-0.5 text-xs font-semibold text-sunset-800">
              <Plus className="size-3.5" aria-hidden /> New
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{addition.title}</span>
              <span className="block text-sm text-ink-soft">
                {addition.timeOfDay[0]!.toUpperCase() + addition.timeOfDay.slice(1)} ·{" "}
                {durationLabel(addition.duration)}
                {addition.why ? ` · ${addition.why}` : ""}
              </span>
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/**
 * When plans meet reality: say what's going on and Voyager proposes a
 * reshaped rest of the day. Nothing changes until you accept it.
 */
export function RethinkDialog({
  open,
  onOpenChange,
  tripId,
  dayId,
  now,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  dayId: string;
  /** "HH:mm" at the destination. */
  now: string;
}) {
  const [note, setNote] = useState("");
  const rethink = useRethinkDay();
  const accept = useAcceptRethink();
  const proposal = rethink.data;

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      rethink.reset();
      setNote("");
    }
  };

  const ask = (reason: string) =>
    rethink.mutate({ tripId, dayId, now, reason });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        title={proposal ? "Here's an idea" : "Rethink the rest of today"}
        description={
          proposal
            ? "Nothing changes unless you say so."
            : "Tell Voyager what's going on and it will suggest a reshaped day. Pinned plans always stay."
        }
        className="max-w-lg"
      >
        <AnimatePresence mode="wait">
          {proposal ? (
            <motion.div
              key="proposal"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <Proposal proposal={proposal} />

              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="ghost" onClick={() => close(false)}>
                  Keep my plan
                </Button>
                <Button
                  variant="accent"
                  loading={accept.isPending}
                  onClick={() =>
                    accept.mutate(
                      { tripId, dayId, proposalId: proposal.id },
                      {
                        onSuccess: () => {
                          toast("Your day has been reshaped");
                          close(false);
                        },
                        onError: () =>
                          toast.error(
                            "That suggestion expired or didn't apply. Ask again?",
                          ),
                      },
                    )
                  }
                >
                  <Check /> Use this plan
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="ask"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <div className="grid grid-cols-2 gap-2">
                {REASONS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    disabled={rethink.isPending}
                    onClick={() => ask(id)}
                    className="flex items-center gap-2.5 rounded-2xl border border-line bg-card px-4 py-3.5 text-left font-semibold outline-none transition-colors hover:border-sunset-300 hover:bg-sunset-50/60 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                  >
                    <Icon className="size-5 text-sunset-700" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>

              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (note.trim().length >= 2) ask(note.trim());
                }}
              >
                <label htmlFor="rethink-note" className="text-sm font-semibold">
                  Or in your own words
                </label>
                <Textarea
                  id="rethink-note"
                  rows={2}
                  maxLength={300}
                  placeholder="My feet hurt, but I'd love one more view at sunset."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="accent"
                    loading={rethink.isPending}
                    disabled={note.trim().length < 2}
                  >
                    <Sparkles /> Ask Voyager
                  </Button>
                </div>
              </form>

              {rethink.isPending && (
                <p className="caption text-center" role="status">
                  Voyager is looking at the rest of your day…
                </p>
              )}
              {rethink.isError && (
                <Alert variant="danger">
                  {aiLimitMessage(rethink.error) ??
                    "We couldn't get a suggestion just now. Try again in a moment."}
                </Alert>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
