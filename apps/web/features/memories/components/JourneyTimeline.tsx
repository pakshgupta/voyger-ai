import { Clock } from "lucide-react";
import Image from "next/image";

import { Card } from "@/components/ui/card";

import type { MemoryBookTimelineItem } from "../types";

interface JourneyTimelineProps {
  timeline: MemoryBookTimelineItem[];
}

export function JourneyTimeline({ timeline }: JourneyTimelineProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Journey Timeline</h2>

        <p className="mt-2 text-muted-foreground">
          Relive the day exactly as it happened.
        </p>
      </div>

      <div className="relative ml-4 border-l-2 border-primary/20 pl-10">
        {timeline.map((item) => (
          <div key={item.id} className="relative mb-12 last:mb-0">
            <span className="absolute -left-[49px] top-8 h-4 w-4 rounded-full border-4 border-background bg-primary" />

            <Card className="overflow-hidden rounded-[28px]">
              <div className="grid lg:grid-cols-[280px_1fr]">
                <div className="relative h-64">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover"
                  />
                </div>

                <div className="p-8">
                  <div className="flex items-center gap-2 text-primary">
                    <Clock className="h-4 w-4" />

                    <span className="font-semibold">{item.time}</span>
                  </div>

                  <h3 className="mt-4 text-2xl font-bold">{item.title}</h3>

                  <p className="mt-3 leading-8 text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        ))}
      </div>
    </section>
  );
}
