import { BudgetStoryData } from "../types";

interface BudgetStoryProps {
  budget: BudgetStoryData;
}

export function BudgetStory({ budget }: BudgetStoryProps) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-28">
      <div className="rounded-[48px] bg-[#EFE7DA] p-16">
        <div className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
          Budget Story
        </div>

        <h2 className="mt-6 text-5xl font-bold">{budget.amount}</h2>

        <p className="mt-8 max-w-3xl text-2xl leading-[2]">
          {budget.description}
        </p>

        <div className="mt-14 flex flex-wrap gap-4">
          {budget.highlights.map((item) => (
            <div
              key={item}
              className="rounded-full bg-white px-6 py-3 text-lg shadow-sm"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
