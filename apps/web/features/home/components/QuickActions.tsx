import type { QuickAction } from "../types";
import { QuickActionCard } from "./QuickActionCard";

interface QuickActionsProps {
  actions: QuickAction[];
}

export function QuickActions({ actions }: QuickActionsProps) {
  return (
    <section className="space-y-8">
      <SectionHeading
        badge="Continue Your Journey"
        title="Where would you like to go next?"
        description="Everything you need is just one click away. Continue planning, revisit memories, or discover your next unforgettable destination."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {actions.map((action) => (
          <QuickActionCard key={action.id} action={action} />
        ))}
      </div>
    </section>
  );
}

interface SectionHeadingProps {
  badge: string;
  title: string;
  description: string;
}

function SectionHeading({ badge, title, description }: SectionHeadingProps) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#2563EB]">
        {badge}
      </p>

      <h2 className="mt-3 text-4xl font-bold tracking-tight">{title}</h2>

      <p className="mt-4 max-w-2xl text-muted-foreground leading-7">
        {description}
      </p>
    </div>
  );
}
