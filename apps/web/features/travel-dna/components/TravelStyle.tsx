import type { TravelStyle as TravelStyleType } from "../types";

interface Props {
  styles: TravelStyleType[];
}

export function TravelStyle({ styles }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-28">
      <div className="mb-16">
        <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
          Explorer Spectrum
        </div>

        <h2 className="mt-6 text-6xl font-bold">Balance of your adventures.</h2>
      </div>

      <div className="space-y-10">
        {styles.map((style) => (
          <div key={style.title}>
            <div className="mb-4 flex justify-between">
              <span className="text-xl">{style.title}</span>

              <span className="font-semibold">{style.score}%</span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-[#E9DFD0]">
              <div
                className="h-full rounded-full bg-[#D97A54]"
                style={{
                  width: `${style.score}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
