import type { TravelDNAInsight } from "../types";

interface TravelDNASectionProps {
  insights: TravelDNAInsight[];
}

export function TravelDNASection({ insights }: TravelDNASectionProps) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-32">
      <div className="text-center">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Travel DNA
        </div>

        <h2 className="mt-6 text-6xl font-bold">Why Voyager picked this.</h2>
      </div>

      <div className="mt-24 space-y-20">
        {insights.map((item) => (
          <div
            key={item.title}
            className="grid items-center gap-10 lg:grid-cols-[1fr_180px]"
          >
            <div>
              <h3 className="text-3xl font-semibold">{item.title}</h3>

              <p className="mt-4 text-lg leading-9 text-muted-foreground">
                {item.description}
              </p>
            </div>

            <div className="text-right text-7xl font-black text-[#D97A54]">
              {item.percentage}%
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
