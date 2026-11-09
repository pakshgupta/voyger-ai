"use client";

import { format, parseISO } from "date-fns";
import { ArrowRight, Check, IndianRupee, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Skeleton } from "@/components/core/Skeleton";
import { ErrorState } from "@/components/core/ErrorState";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ROUTES } from "@/constants/routes";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { requestErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import {
  useAddExpense,
  useDeleteExpense,
  useGroupExpenses,
  useSettle,
} from "@/queries/group";

import type { ExpenseCategory, Group, GroupExpense } from "../types";

const CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "food", label: "Food" },
  { value: "accommodation", label: "Stay" },
  { value: "transport", label: "Local travel" },
  { value: "flight", label: "Tickets" },
  { value: "activity", label: "Things to do" },
  { value: "shopping", label: "Shopping" },
  { value: "other", label: "Other" },
];

const CATEGORY_LABEL = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label]),
) as Record<ExpenseCategory, string>;

/**
 * The trip's shared money: who paid what, where everyone stands, and the
 * fewest payments that settle it, each one a tap away on UPI.
 */
export function Expenses({ group }: { group: Group }) {
  const tripId = group.trip.id;
  const ledger = useGroupExpenses(tripId);
  const settle = useSettle(tripId);
  const remove = useDeleteExpense(tripId);
  const [adding, setAdding] = useState(false);

  const nameOf = useMemo(() => {
    const names = new Map(group.members.map((m) => [m.id, m.name]));
    return (id: string) =>
      id === group.you ? "You" : (names.get(id) ?? "Someone who left");
  }, [group]);

  if (ledger.isLoading) {
    return <Skeleton className="h-64 rounded-xl" />;
  }
  if (ledger.isError || !ledger.data) {
    return (
      <ErrorState
        title="We couldn't load the trip's expenses"
        onRetry={() => void ledger.refetch()}
      />
    );
  }

  const { currency, expenses, balances, settleUp, total } = ledger.data;
  const money = (n: number) => formatMoney(n, currency);
  const mine = balances.find((b) => b.travelerId === group.you);
  const youHaveUpi = group.members.some((m) => m.you && m.upiId);
  const owedToYou = settleUp.some((t) => t.to === group.you);

  const markPaid = (from: string, to: string, amount: number) =>
    settle.mutate(
      { from, to, amount },
      {
        onSuccess: () => toast.success("Marked as paid"),
        onError: (error) => toast.error(requestErrorMessage(error)),
      },
    );

  return (
    <section aria-labelledby="money-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="money-heading" className="text-base font-semibold">
          Shared costs
        </h2>
        {!adding && (
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus /> Add an expense
          </Button>
        )}
      </div>

      <dl className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-card">
        <Stat label="Group spent" value={money(total)} />
        <Stat label="Your share" value={money(mine?.share ?? 0)} />
        <Stat
          label={
            !mine || Math.abs(mine.net) < 0.01
              ? "You're even"
              : mine.net > 0
                ? "You get back"
                : "You owe"
          }
          value={money(Math.abs(mine?.net ?? 0))}
          tone={
            !mine || Math.abs(mine.net) < 0.01
              ? undefined
              : mine.net > 0
                ? "text-moss-700"
                : "text-brick-700"
          }
        />
      </dl>

      {adding && (
        <ExpenseForm
          group={group}
          currency={currency}
          onDone={() => setAdding(false)}
        />
      )}

      {settleUp.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">To settle up</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {settleUp.map((t) => (
              <li
                key={`${t.from}-${t.to}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5"
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
                  <span className="font-semibold">{nameOf(t.from)}</span>
                  <ArrowRight className="size-3.5 text-ink-mute" aria-label="pays" />
                  <span className="font-semibold">{nameOf(t.to)}</span>
                  <span className="ml-auto font-semibold tabular-nums">
                    {money(t.amount)}
                  </span>
                </span>
                <span className="flex gap-1.5">
                  {t.from === group.you && t.upiLink && (
                    <Button size="xs" asChild>
                      <a href={t.upiLink}>
                        <IndianRupee /> Pay with UPI
                      </a>
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={settle.isPending}
                    onClick={() => markPaid(t.from, t.to, t.amount)}
                  >
                    <Check /> Mark as paid
                  </Button>
                </span>
              </li>
            ))}
          </ul>
          <p className="caption">
            The fewest payments that clear everything. UPI opens your payment
            app with the amount filled in; mark it paid once the money has
            gone.
            {owedToYou && !youHaveUpi && (
              <>
                {" "}
                <Link
                  href={ROUTES.PROFILE}
                  className="font-semibold text-ocean-700 underline-offset-4 hover:underline"
                >
                  Add your UPI ID
                </Link>{" "}
                so friends can pay you in one tap.
              </>
            )}
          </p>
        </div>
      )}

      {expenses.length === 0 ? (
        !adding && (
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-soft">
            Nothing spent yet. Add what someone pays for (the stay, a cab,
            dinner) and Voyager keeps track of who owes whom.
          </p>
        )
      ) : (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Everything spent</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {expenses.map((e) => (
              <ExpenseRow
                key={e.id}
                expense={e}
                money={money}
                nameOf={nameOf}
                everyone={group.members.length}
                canDelete={e.mine || group.role === "owner"}
                deleting={remove.isPending && remove.variables === e.id}
                onDelete={() =>
                  remove.mutate(e.id, {
                    onError: (error) => toast.error(requestErrorMessage(error)),
                  })
                }
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="min-w-0 px-3 py-3 sm:px-4">
      <dt className="truncate text-xs text-ink-soft">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 truncate text-[0.9375rem] font-semibold tabular-nums sm:text-base",
          tone,
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function ExpenseRow({
  expense: e,
  money,
  nameOf,
  everyone,
  canDelete,
  deleting,
  onDelete,
}: {
  expense: GroupExpense;
  money: (n: number) => string;
  nameOf: (id: string) => string;
  everyone: number;
  canDelete: boolean;
  deleting: boolean;
  onDelete: () => void;
}) {
  const split =
    e.splitBetween.length === 0 || e.splitBetween.length === everyone
      ? "split between everyone"
      : e.splitBetween.length === 1
        ? `for ${nameOf(e.splitBetween[0]!)}`
        : `split between ${e.splitBetween.map(nameOf).join(", ")}`;

  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1 text-sm">
        {e.settledTo ? (
          <span className="text-ink-soft">
            <span className="font-semibold text-foreground">
              {nameOf(e.paidBy)}
            </span>{" "}
            paid{" "}
            <span className="font-semibold text-foreground">
              {nameOf(e.settledTo)}
            </span>{" "}
            back
          </span>
        ) : (
          <span className="font-semibold">{e.title}</span>
        )}
        <span className="block text-xs text-ink-soft">
          {format(parseISO(e.date), "d MMM")}
          {!e.settledTo && (
            <>
              {" · "}
              {nameOf(e.paidBy)} paid, {split} · {CATEGORY_LABEL[e.category]}
            </>
          )}
        </span>
      </span>
      <span
        className={cn(
          "shrink-0 text-sm font-semibold tabular-nums",
          e.settledTo && "text-moss-700",
        )}
      >
        {money(e.amount)}
      </span>
      {canDelete && (
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={`Delete ${e.settledTo ? "this payment" : e.title}`}
          loading={deleting}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      )}
    </li>
  );
}

function ExpenseForm({
  group,
  currency,
  onDone,
}: {
  group: Group;
  currency: string;
  onDone: () => void;
}) {
  const add = useAddExpense(group.trip.id);
  const everyone = group.members.map((m) => m.id);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(group.you);
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [between, setBetween] = useState<string[]>(everyone);
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) =>
    setBetween((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount.replace(/,/g, ""));
    if (!title.trim()) return setError("What was it for?");
    if (!Number.isFinite(value) || value <= 0) {
      return setError("Enter an amount above zero.");
    }
    if (between.length === 0) return setError("Pick who shares it.");
    setError(null);

    add.mutate(
      {
        title: title.trim(),
        amount: value,
        paidBy,
        category,
        // Everyone is the default; send the list only when it's narrower.
        splitBetween: between.length === everyone.length ? undefined : between,
      },
      {
        onSuccess: () => {
          toast.success("Expense added");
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
      className="space-y-4 rounded-xl border border-line bg-card p-4"
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <Field label="What for">
          {(control) => (
            <Input
              {...control}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dinner on Mall Road"
              maxLength={150}
              autoFocus
            />
          )}
        </Field>
        <Field label={`Amount (${currency})`}>
          {(control) => (
            <Input
              {...control}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="0"
            />
          )}
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Paid by">
          {(control) => (
            <NativeSelect
              {...control}
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.you ? `You (${m.name})` : m.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Kind">
          {(control) => (
            <NativeSelect
              {...control}
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-semibold">Split between</legend>
        <div className="flex flex-wrap gap-1.5">
          {group.members.map((m) => {
            const on = between.includes(m.id);
            return (
              <label
                key={m.id}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                  on
                    ? "border-ocean-600 bg-ocean-50 text-ocean-800"
                    : "border-line-strong bg-card text-ink-soft",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => toggle(m.id)}
                />
                {on && <Check className="size-3.5" aria-hidden />}
                {m.you ? "You" : m.name}
              </label>
            );
          })}
        </div>
        <p className="caption">Split equally between the people ticked.</p>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-brick-700">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={add.isPending}>
          Add expense
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
