import type { TravelMilestone } from "../types";

interface Props {
  timeline: TravelMilestone[];
}

export function TravelTimeline({ timeline }: Props) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-28">
      <div className="mb-16">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Journey Timeline
        </div>

        <h2 className="mt-5 text-6xl font-bold">Your story so far.</h2>
      </div>

      <div className="space-y-14">
        {timeline.map((item) => (
          <div key={item.id} className="flex gap-8">
            <div className="w-24 font-bold text-sunset-700">{item.year}</div>

            <div>
              <h3 className="text-3xl font-bold">{item.title}</h3>

              <p className="mt-4 text-lg leading-8 text-muted-foreground">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
