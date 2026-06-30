import { TravelTipCard } from "./TravelTipCard";

import type { TravelTip } from "../types";

interface Props {
  tips: TravelTip[];
}

export function TravelTips({ tips }: Props) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">AI Travel Tips</h2>

        <p className="mt-2 text-muted-foreground">
          Helpful recommendations based on your itinerary.
        </p>
      </div>

      <div className="space-y-5">
        {tips.map((tip) => (
          <TravelTipCard key={tip.id} tip={tip} />
        ))}
      </div>
    </section>
  );
}
