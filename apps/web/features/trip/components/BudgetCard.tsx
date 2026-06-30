import { Wallet } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import type { TripBudget } from "../types";

interface BudgetCardProps {
  budget: TripBudget;
}

export function BudgetCard({ budget }: BudgetCardProps) {
  const percentage = (budget.spent / budget.total) * 100;

  return (
    <Card className="rounded-[32px] p-8">
      <div className="flex items-center gap-3">
        <Wallet className="h-6 w-6 text-primary" />

        <h2 className="text-2xl font-bold">Budget</h2>
      </div>

      <div className="mt-8">
        <Progress value={percentage} />

        <div className="mt-6 flex justify-between">
          <div>
            <div className="text-sm text-muted-foreground">Spent</div>

            <div className="text-2xl font-bold">
              {budget.currency}
              {budget.spent.toLocaleString()}
            </div>
          </div>

          <div className="text-right">
            <div className="text-sm text-muted-foreground">Remaining</div>

            <div className="text-2xl font-bold text-primary">
              {budget.currency}
              {budget.remaining.toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
