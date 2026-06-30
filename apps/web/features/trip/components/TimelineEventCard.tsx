import { CheckCircle2, Clock } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import type { TimelineEvent } from "../types";

interface TimelineEventCardProps {
  event: TimelineEvent;

  last: boolean;
}

export function TimelineEventCard({ event, last }: TimelineEventCardProps) {
  return (
    <div className="relative flex gap-6">
      <div className="flex flex-col items-center">
        <div
          className={`flex h-6 w-6 items-center justify-center rounded-full ${
            event.completed
              ? "bg-primary text-white"
              : event.current
                ? "border-4 border-primary bg-background"
                : "bg-muted"
          }`}
        >
          {event.completed && <CheckCircle2 className="h-4 w-4" />}
        </div>

        {!last && <div className="mt-2 h-full w-[2px] bg-border" />}
      </div>

      <Card
        className={`flex-1 overflow-hidden rounded-[28px] transition-all ${
          event.current ? "ring-2 ring-primary shadow-lg" : ""
        }`}
      >
        <div className="grid md:grid-cols-[220px_1fr]">
          <div className="relative h-56">
            <Image
              src={event.image}
              alt={event.title}
              fill
              className="object-cover"
            />
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between">
              <Badge variant={event.current ? "default" : "secondary"}>
                {event.category}
              </Badge>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {event.time}
              </div>
            </div>

            <h3 className="mt-5 text-2xl font-bold">{event.title}</h3>

            <p className="mt-3 leading-7 text-muted-foreground">
              {event.description}
            </p>

            {event.current && (
              <div className="mt-6 inline-flex rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white">
                Happening Now
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
