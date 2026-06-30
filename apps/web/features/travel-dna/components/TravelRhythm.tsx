import { TravelRhythmData } from "../types";

interface Props {
  rhythm: TravelRhythmData;
}

export function TravelRhythm({ rhythm }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="rounded-[48px] bg-[#EFE7DA] p-16">
        <div className="uppercase tracking-[0.35em] text-sm">Travel Rhythm</div>

        <div className="mt-8 text-6xl font-bold">{rhythm.averageBudget}</div>

        <p className="mt-5 max-w-2xl text-xl leading-9 text-muted-foreground">
          Most of your journeys balance comfort with memorable experiences
          rather than luxury.
        </p>

        <div className="mt-14 grid gap-8 md:grid-cols-3">
          <Metric label="Luxury" value={rhythm.luxury} />

          <Metric label="Comfort" value={rhythm.comfort} />

          <Metric label="Backpacking" value={rhythm.backpacking} />
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-5xl font-black text-[#D97A54]">{value}%</div>

      <div className="mt-3 text-lg">{label}</div>
    </div>
  );
}
