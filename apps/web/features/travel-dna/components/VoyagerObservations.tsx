import { VoyagerObservation } from "../types";

interface Props {
  observations: VoyagerObservation[];
}

export function VoyagerObservations({ observations }: Props) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-32">
      <div className="text-center">
        <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
          Voyager Observations
        </div>

        <h2 className="mt-6 text-6xl font-bold">Things I've noticed.</h2>
      </div>

      <div className="mt-20 space-y-20">
        {observations.map((item) => (
          <div key={item.id}>
            <h3 className="text-3xl font-bold">{item.title}</h3>

            <p className="mt-6 text-xl leading-10 text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
