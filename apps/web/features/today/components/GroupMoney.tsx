"use client";

import { IndianRupee, Plus, Users } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { formatMoney } from "@/features/trip/lib/itinerary";
import { useGroup, useGroupExpenses } from "@/queries/group";

/**
 * Where you stand with the group, mid-trip: what you owe or are owed, a tap
 * to pay on UPI, and a way to add what you just paid. Only for trips that
 * friends have joined.
 */
export function GroupMoney({ tripId }: { tripId: string }) {
  const group = useGroup(tripId);
  const shared = (group.data?.members.length ?? 0) > 1;
  const ledger = useGroupExpenses(shared ? tripId : null);

  if (!shared || !group.data || !ledger.data) return null;

  const { currency, settleUp, total } = ledger.data;
  const you = group.data.you;
  const money = (n: number) => formatMoney(n, currency);
  const nameOf = (id: string) =>
    group.data.members.find((m) => m.id === id)?.name ?? "someone";
  const yours = settleUp.filter((t) => t.from === you || t.to === you);
  const groupHref = `${ROUTES.GROUP}?id=${tripId}`;

  return (
    <section
      aria-labelledby="group-money-heading"
      className="rounded-2xl border border-line bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Users className="size-4 text-ocean-700" aria-hidden />
        <h2 id="group-money-heading" className="heading-3">
          Shared costs
        </h2>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {money(total)} spent together so far.
      </p>

      {yours.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-moss-700">
          You&apos;re all square.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {yours.slice(0, 3).map((t) => (
            <li
              key={`${t.from}-${t.to}`}
              className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm"
            >
              <span className="min-w-0 flex-1">
                {t.from === you ? (
                  <>
                    You owe <span className="font-semibold">{nameOf(t.to)}</span>
                  </>
                ) : (
                  <>
                    <span className="font-semibold">{nameOf(t.from)}</span> owes
                    you
                  </>
                )}
              </span>
              <span
                className={
                  t.from === you
                    ? "font-semibold tabular-nums text-brick-700"
                    : "font-semibold tabular-nums text-moss-700"
                }
              >
                {money(t.amount)}
              </span>
              {t.from === you && t.upiLink && (
                <Button size="xs" asChild>
                  <a href={t.upiLink}>
                    <IndianRupee /> Pay with UPI
                  </a>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" asChild>
          <Link href={groupHref}>
            <Plus /> Add an expense
          </Link>
        </Button>
        <Button size="sm" variant="ghost" asChild>
          <Link href={groupHref}>See everything</Link>
        </Button>
      </div>
    </section>
  );
}
