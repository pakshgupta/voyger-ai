"use client";

import { CalendarX2 } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { EmptyState } from "@/components/core/EmptyState";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

import { flattenDays } from "../lib/itinerary";
import type { Itinerary } from "../types";
import { EditableItinerary } from "./editor/EditableItinerary";

export function ItineraryView({ itinerary }: { itinerary: Itinerary }) {
  const days = useMemo(() => flattenDays(itinerary), [itinerary]);
  const first = days[0];

  if (!first) {
    return (
      <EmptyState
        icon={<CalendarX2 />}
        title="No itinerary yet"
        description="This trip doesn't have any days planned. Ask Voyager to draft an itinerary you can review."
        action={
          <Button asChild variant="accent">
            <Link href={ROUTES.PLANNER}>Plan with Voyager</Link>
          </Button>
        }
      />
    );
  }

  return <EditableItinerary itinerary={itinerary} />;
}
