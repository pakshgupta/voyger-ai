import { Coffee, Footprints, Globe, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";

export function TravelRecapCard() {
  return (
    <Card className="rounded-[32px] bg-gradient-to-br from-primary to-blue-500 p-10 text-white">
      <div className="flex items-center gap-3">
        <Sparkles className="h-6 w-6" />

        <h2 className="text-3xl font-bold">AI Travel Recap</h2>
      </div>

      <p className="mt-6 max-w-3xl text-lg leading-9 text-white/90">
        This journey was slower than your previous ones. You spent more time
        walking, discovering cafés, and enjoying local neighborhoods than
        checking off tourist attractions.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <div className="rounded-3xl bg-white/10 p-6">
          <Footprints className="h-7 w-7" />

          <div className="mt-4 text-4xl font-bold">28 km</div>

          <div>Walked</div>
        </div>

        <div className="rounded-3xl bg-white/10 p-6">
          <Coffee className="h-7 w-7" />

          <div className="mt-4 text-4xl font-bold">17</div>

          <div>Cafés</div>
        </div>

        <div className="rounded-3xl bg-white/10 p-6">
          <Globe className="h-7 w-7" />

          <div className="mt-4 text-4xl font-bold">12</div>

          <div>Places</div>
        </div>
      </div>
    </Card>
  );
}
