import { Compass } from "lucide-react";

import type { JourneyEnding as JourneyEndingData } from "../types";

interface Props {
  ending: JourneyEndingData;
}

export function JourneyEnding({ ending }: Props) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-40 text-center">
      <Compass className="mx-auto h-16 w-16 text-sunset-700" />

      <h2 className="mt-10 text-6xl font-bold">{ending.title}</h2>

      <p className="mx-auto mt-10 max-w-3xl text-2xl leading-[2] text-muted-foreground">
        {ending.description}
      </p>
    </section>
  );
}
