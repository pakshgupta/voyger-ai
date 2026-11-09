/**
 * Who owes whom on a shared trip. Amounts are worked in the smallest unit
 * (paise) so shares always add up exactly; a remainder goes to the first
 * people in the split, one paisa each.
 */

export interface LedgerEntry {
  /** Who paid. */
  paidBy: string;
  /** In the trip currency, e.g. 1500.5. */
  amount: number;
  /** Who shares it; empty means the payer alone. */
  splitBetween: string[];
  /** Set when this is someone paying another back, not spending. */
  settledTo?: string | null;
}

export interface Balance {
  travelerId: string;
  /** Positive: is owed money. Negative: owes. */
  net: number;
  /** What they spent on the group (their share of expenses). */
  share: number;
  /** What they paid for expenses. */
  paid: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

const toPaise = (n: number) => Math.round(n * 100);
const toRupees = (p: number) => p / 100;

export function balancesOf(
  members: string[],
  entries: LedgerEntry[],
): Balance[] {
  const net = new Map(members.map((m) => [m, 0]));
  const share = new Map(members.map((m) => [m, 0]));
  const paid = new Map(members.map((m) => [m, 0]));
  const add = (map: Map<string, number>, id: string, paise: number) =>
    map.set(id, (map.get(id) ?? 0) + paise);

  for (const entry of entries) {
    const amount = toPaise(entry.amount);
    if (amount <= 0) continue;

    if (entry.settledTo) {
      // Paying someone back: the payer's debt shrinks, the payee's credit too.
      add(net, entry.paidBy, amount);
      add(net, entry.settledTo, -amount);
      continue;
    }

    const between = entry.splitBetween.length
      ? [...new Set(entry.splitBetween)]
      : [entry.paidBy];
    const each = Math.floor(amount / between.length);
    let remainder = amount - each * between.length;

    add(net, entry.paidBy, amount);
    add(paid, entry.paidBy, amount);
    for (const id of between) {
      const part = each + (remainder-- > 0 ? 1 : 0);
      add(net, id, -part);
      add(share, id, part);
    }
  }

  return [...net.keys()].map((id) => ({
    travelerId: id,
    net: toRupees(net.get(id) ?? 0),
    share: toRupees(share.get(id) ?? 0),
    paid: toRupees(paid.get(id) ?? 0),
  }));
}

/**
 * The fewest payments that settle everyone: the biggest debtor pays the
 * biggest creditor, again and again. At most one payment fewer than the
 * people involved.
 */
export function settleUp(balances: Balance[]): Transfer[] {
  const owes = balances
    .filter((b) => b.net < 0)
    .map((b) => ({ id: b.travelerId, left: -toPaise(b.net) }));
  const owed = balances
    .filter((b) => b.net > 0)
    .map((b) => ({ id: b.travelerId, left: toPaise(b.net) }));
  const transfers: Transfer[] = [];

  while (owes.length && owed.length) {
    owes.sort((a, b) => b.left - a.left);
    owed.sort((a, b) => b.left - a.left);
    const debtor = owes[0];
    const creditor = owed[0];
    const paise = Math.min(debtor.left, creditor.left);

    if (paise > 0) {
      transfers.push({
        from: debtor.id,
        to: creditor.id,
        amount: toRupees(paise),
      });
    }
    debtor.left -= paise;
    creditor.left -= paise;
    if (debtor.left <= 0) owes.shift();
    if (creditor.left <= 0) owed.shift();
  }

  return transfers;
}

/**
 * A UPI payment link that opens the payer's UPI app with everything filled
 * in. Amounts are in rupees: only offered when the trip is in INR.
 */
export function upiPayLink(input: {
  upiId: string;
  name: string;
  amount: number;
  note: string;
}): string {
  const params = new URLSearchParams({
    pa: input.upiId,
    pn: input.name,
    am: input.amount.toFixed(2),
    cu: 'INR',
    tn: input.note.slice(0, 50),
  });
  return `upi://pay?${params.toString()}`;
}
