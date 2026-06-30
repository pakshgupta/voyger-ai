import { QuickActionCard } from "./QuickActionCard";

import type { ActionButton } from "../types";

interface Props {
  actions: ActionButton[];
}

export function QuickActions({ actions }: Props) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Quick Actions</h2>

        <p className="mt-2 text-muted-foreground">
          Frequently used travel tools.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {actions.map((action) => (
          <QuickActionCard key={action.id} action={action} />
        ))}
      </div>
    </section>
  );
}
