import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function WrappedHero() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-40 text-center">
      <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
        Voyager Wrapped
      </div>

      <h2 className="mt-6 text-7xl font-black">Your year in travel.</h2>

      <p className="mx-auto mt-10 max-w-3xl text-2xl leading-[2] text-muted-foreground">
        Every memory, every city, every sunrise and every quiet café combined
        into one beautiful story.
      </p>

      <Button size="lg" className="mt-16 rounded-full px-10">
        View Travel Wrapped
        <ArrowRight className="ml-3 h-5 w-5" />
      </Button>
    </section>
  );
}
