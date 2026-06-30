import { Banknote, Coffee, Hotel, Plane } from "lucide-react";

import { Card } from "@/components/ui/card";

const expenses = [
  {
    label: "Flights",
    amount: "₹58,000",
    icon: Plane,
  },
  {
    label: "Hotels",
    amount: "₹42,000",
    icon: Hotel,
  },
  {
    label: "Food",
    amount: "₹19,000",
    icon: Coffee,
  },
  {
    label: "Other",
    amount: "₹11,000",
    icon: Banknote,
  },
];

export function ExpenseSummary() {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Trip Expenses</h2>

        <p className="mt-2 text-muted-foreground">
          Estimated spending during this journey.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        {expenses.map((expense) => {
          const Icon = expense.icon;

          return (
            <Card key={expense.label} className="rounded-[28px] p-6">
              <Icon className="h-7 w-7 text-primary" />

              <div className="mt-5 text-3xl font-bold">{expense.amount}</div>

              <div className="text-muted-foreground">{expense.label}</div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
