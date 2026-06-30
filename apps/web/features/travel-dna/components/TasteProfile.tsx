import { TasteProfileData } from "../types";

interface Props {
  taste: TasteProfileData[];
}

export function TasteProfile({ taste }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-32">
      <div className="mb-16">
        <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
          Taste Profile
        </div>

        <h2 className="mt-6 text-6xl font-bold">
          The flavors you keep coming back to.
        </h2>
      </div>

      <div className="space-y-8">
        {taste.map((item) => (
          <div key={item.cuisine}>
            <div className="mb-3 flex justify-between">
              <span className="text-xl">{item.cuisine}</span>

              <span>{item.percentage}%</span>
            </div>

            <div className="h-3 rounded-full bg-[#E8DDD0]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${item.percentage}%`,
                  background: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
