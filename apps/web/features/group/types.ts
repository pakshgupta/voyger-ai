/** Shapes of the group API (`/trips/:id/group`, `/expenses`, `/polls`, `/invites`). */

export type GroupRole = "owner" | "member";

export interface GroupMember {
  /** Traveler id: what expenses and votes point at. */
  id: string;
  name: string;
  role: GroupRole;
  you: boolean;
  upiId: string | null;
}

export interface Group {
  trip: {
    id: string;
    title: string;
    destination: string | null;
    startDate: string;
    endDate: string;
  };
  role: GroupRole;
  /** Your traveler id. */
  you: string;
  members: GroupMember[];
  /** Only for the owner. */
  invite?: { active: boolean; expiresAt: string | null };
}

export interface InviteLink {
  /** Shown once: only its hash is kept on the server. */
  token: string;
  expiresAt: string;
}

export interface InvitePreview {
  tripId: string;
  title: string;
  destination: string | null;
  startDate: string;
  endDate: string;
  invitedBy: string;
  members: number;
  alreadyIn: boolean;
}

export type ExpenseCategory =
  | "accommodation"
  | "food"
  | "transport"
  | "activity"
  | "shopping"
  | "flight"
  | "other";

export interface GroupExpense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  paidBy: string;
  splitBetween: string[];
  /** Set when this is someone paying another back. */
  settledTo: string | null;
  /** You added it, so you can delete it. */
  mine: boolean;
}

export interface Balance {
  travelerId: string;
  /** Positive: is owed. Negative: owes. */
  net: number;
  share: number;
  paid: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
  /** When the payee saved a UPI ID and the trip is in INR. */
  upiLink?: string;
}

export interface GroupExpenses {
  currency: string;
  you: string;
  /** Spending only; paying back isn't counted. */
  total: number;
  expenses: GroupExpense[];
  balances: Balance[];
  settleUp: Transfer[];
}

export interface AddExpenseBody {
  title: string;
  amount: number;
  paidBy: string;
  splitBetween?: string[];
  category?: ExpenseCategory;
  date?: string;
}

export interface SettlementBody {
  from: string;
  to: string;
  amount: number;
}

export interface Poll {
  id: string;
  question: string;
  closed: boolean;
  createdByYou: boolean;
  yourVote: string | null;
  options: { id: string; label: string; voters: string[] }[];
}

export interface CreatePollBody {
  question: string;
  options: string[];
}
