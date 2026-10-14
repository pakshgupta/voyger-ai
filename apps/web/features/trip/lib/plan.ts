import { wallClock } from "@/lib/dates";
import type { Plan } from "@/features/planner/types";

import type { Itinerary } from "../types";
import { flattenDays } from "./itinerary";

/**
 * A saved trip in the planner's `Plan` shape, so the views built for the
 * review (photos, weather, day maps) render saved trips too.
 */
export function itineraryToPlan(itinerary: Itinerary): Plan {
  const days = flattenDays(itinerary);

  return {
    tripTitle: itinerary.trip.title,
    destination: itinerary.stays[0]?.title ?? itinerary.trip.title,
    summary: itinerary.trip.description ?? "",
    stay: itinerary.context?.stay ?? null,
    itinerary: days.map((day, index) => ({
      day: index + 1,
      title: day.title ?? `Day ${index + 1}`,
      summary: day.summary ?? "",
      activities: day.activities.map((activity) => ({
        time: wallClock(activity.startTime),
        title: activity.title,
        description: activity.description ?? "",
        estimatedCost: activity.estimatedCost?.amount || null,
      })),
    })),
    travelTips: [],
    packingHighlights: [],
  };
}
