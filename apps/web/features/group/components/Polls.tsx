"use client";

import { Check, Lock, Plus, Vote, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { requestErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import {
  useClosePoll,
  useCreatePoll,
  usePolls,
  useVote,
} from "@/queries/group";

import type { Group, Poll } from "../types";

const MAX_OPTIONS = 8;

/** Quick group decisions: which day trip, which cafe, what time to leave. */
export function Polls({ group }: { group: Group }) {
  const tripId = group.trip.id;
  const polls = usePolls(tripId);
  const [asking, setAsking] = useState(false);

  return (
    <section aria-labelledby="polls-heading" className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <h2 id="polls-heading" className="text-base font-semibold">
          Decide together
        </h2>
        {!asking && (
          <Button size="sm" variant="outline" onClick={() => setAsking(true)}>
            <Plus /> Ask the group
          </Button>
        )}
      </div>

      {asking && (
        <PollForm tripId={tripId} onDone={() => setAsking(false)} />
      )}

      {polls.isLoading && <Skeleton className="h-32 rounded-xl" />}
      {polls.isError && (
        <ErrorState
          title="We couldn't load the polls"
          onRetry={() => void polls.refetch()}
        />
      )}
      {polls.data?.length === 0 && !asking && (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-soft">
          No polls yet. Ask the group something like &ldquo;Kempty Falls or
          Dhanaulti on day 2?&rdquo;
        </p>
      )}
      {polls.data?.map((poll) => (
        <PollCard key={poll.id} poll={poll} group={group} />
      ))}
    </section>
  );
}

function PollCard({ poll, group }: { poll: Poll; group: Group }) {
  const tripId = group.trip.id;
  const vote = useVote(tripId);
  const close = useClosePoll(tripId);
  const names = new Map(group.members.map((m) => [m.id, m.you ? "You" : m.name]));
  const votes = poll.options.reduce((sum, o) => sum + o.voters.length, 0);
  const top = Math.max(0, ...poll.options.map((o) => o.voters.length));
  const canClose = !poll.closed && (poll.createdByYou || group.role === "owner");

  const choose = (optionId: string) =>
    vote.mutate(
      { pollId: poll.id, optionId },
      { onError: (error) => toast.error(requestErrorMessage(error)) },
    );

  return (
    <article className="space-y-3 rounded-xl border border-line bg-card p-4">
      <header className="flex items-start gap-2">
        <Vote className="mt-0.5 size-4 shrink-0 text-ocean-700" aria-hidden />
        <h3 className="min-w-0 flex-1 text-sm font-semibold">{poll.question}</h3>
        {poll.closed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-paper-deep px-2 py-0.5 text-xs text-ink-soft">
            <Lock className="size-3" aria-hidden /> Closed
          </span>
        )}
      </header>

      <ul className="space-y-1.5">
        {poll.options.map((o) => {
          const share = votes ? Math.round((o.voters.length / votes) * 100) : 0;
          const yours = poll.yourVote === o.id;
          const winner = poll.closed && top > 0 && o.voters.length === top;

          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={poll.closed || vote.isPending}
                onClick={() => choose(o.id)}
                aria-pressed={yours}
                className={cn(
                  "relative flex w-full items-center gap-2 overflow-hidden rounded-lg border px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:outline-2 focus-visible:outline-ring enabled:hover:border-ocean-400 disabled:cursor-default",
                  yours ? "border-ocean-600" : "border-line",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-0 left-0 transition-[width] duration-300",
                    winner ? "bg-moss-50" : "bg-ocean-50",
                  )}
                  style={{ width: `${share}%` }}
                />
                <span className="relative flex min-w-0 flex-1 items-center gap-1.5">
                  {yours && <Check className="size-3.5 text-ocean-700" aria-hidden />}
                  <span className={cn("truncate", (yours || winner) && "font-semibold")}>
                    {o.label}
                  </span>
                </span>
                <span className="relative shrink-0 text-xs text-ink-soft tabular-nums">
                  {o.voters.length > 0 &&
                    o.voters.map((id) => names.get(id) ?? "?").join(", ")}
                  {o.voters.length > 0 && " · "}
                  {share}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <footer className="flex flex-wrap items-center justify-between gap-2">
        <p className="caption">
          {votes === 0
            ? "No votes yet."
            : `${votes} of ${group.members.length} voted.`}
          {!poll.closed && poll.yourVote && " You can change your vote."}
        </p>
        {canClose && (
          <Button
            size="xs"
            variant="ghost"
            loading={close.isPending}
            onClick={() => close.mutate(poll.id)}
          >
            <Lock /> Close the poll
          </Button>
        )}
      </footer>
    </article>
  );
}

function PollForm({ tripId, onDone }: { tripId: string; onDone: () => void }) {
  const create = useCreatePoll(tripId);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [error, setError] = useState<string | null>(null);

  const setOption = (i: number, value: string) =>
    setOptions((all) => all.map((o, j) => (j === i ? value : o)));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const filled = options.map((o) => o.trim()).filter(Boolean);
    const unique = [...new Set(filled.map((o) => o.toLowerCase()))];
    if (question.trim().length < 3) return setError("Ask a question.");
    if (filled.length < 2) return setError("Give at least two choices.");
    if (unique.length !== filled.length) {
      return setError("Each choice should be different.");
    }
    setError(null);

    create.mutate(
      { question: question.trim(), options: filled },
      {
        onSuccess: () => {
          toast.success("Poll added");
          onDone();
        },
        onError: (err) => setError(requestErrorMessage(err)),
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="space-y-3 rounded-xl border border-line bg-card p-4"
    >
      <Field label="Question">
        {(control) => (
          <Input
            {...control}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Where on day 2?"
            maxLength={200}
            autoFocus
          />
        )}
      </Field>

      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-semibold">Choices</legend>
        {options.map((option, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Input
              value={option}
              onChange={(e) => setOption(i, e.target.value)}
              placeholder={`Choice ${i + 1}`}
              aria-label={`Choice ${i + 1}`}
              maxLength={100}
            />
            {options.length > 2 && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={`Remove choice ${i + 1}`}
                onClick={() => setOptions((all) => all.filter((_, j) => j !== i))}
              >
                <X />
              </Button>
            )}
          </div>
        ))}
        {options.length < MAX_OPTIONS && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => setOptions((all) => [...all, ""])}
          >
            <Plus /> Add a choice
          </Button>
        )}
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-brick-700">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={create.isPending}>
          Ask the group
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
