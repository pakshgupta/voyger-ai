import { Check } from "lucide-react";

import type { PackingSuggestion } from "../types";

interface Props {
  packing: PackingSuggestion;
}

export function PackingGuide({ packing }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-28">
      <div className="grid lg:grid-cols-2 gap-20">
        <div>
          <div className="text-7xl">☀️</div>

          <h2 className="mt-8 text-5xl font-bold">{packing.temperature}°</h2>

          <p className="mt-5 text-xl">Perfect weather for slow travel.</p>
        </div>

        <div className="space-y-6">
          {packing.items.map((item) => (
            <div key={item} className="flex items-center gap-4 text-xl">
              <Check />

              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
