import { ShieldCheck } from "lucide-react";

const STEPS = [
  {
    title: "Tell Voyager the basics",
    body: "Where, when, and what you enjoy. Add a budget if you have one.",
  },
  {
    title: "Review the draft",
    body: "See it day by day. Ask for changes as many times as the plan allows.",
  },
  {
    title: "Save it as a trip",
    body: "Only then does it become a trip you can open, change and travel with.",
  },
];

export function HowItWorks() {
  return (
    <aside className="space-y-6 lg:sticky lg:top-24">
      <ol className="space-y-5">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span
              aria-hidden
              className="grid size-8 shrink-0 place-items-center rounded-full bg-ocean-50 font-display text-base font-semibold text-ocean-800"
            >
              {i + 1}
            </span>
            <div>
              <h2 className="text-[0.9375rem] font-semibold">{step.title}</h2>
              <p className="mt-0.5 text-sm text-ink-soft">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="flex items-start gap-2.5 rounded-2xl bg-lagoon-50 p-4 text-sm text-lagoon-800">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        You stay in control. Voyager only suggests; it never books or saves
        anything without your approval.
      </p>
    </aside>
  );
}
