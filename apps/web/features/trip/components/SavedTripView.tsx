"use client";

import { Sparkles } from "lucide-react";
import { Tabs } from "radix-ui";
import { useMemo } from "react";

import {
  FlightsPanel,
  HotelsPanel,
  PlacesPanel,
  RestaurantsPanel,
  SOURCE_LABEL,
  type PickingProps,
} from "@/features/planner/components/OptionsPanel";
import { MapPanel } from "@/features/planner/components/MapPanel";
import { TripHero } from "@/features/planner/components/TripHero";
import { VenuePhoto } from "@/features/planner/components/VenuePhoto";
import { WeatherStrip } from "@/features/planner/components/WeatherStrip";
import {
  allVenues,
  EMPTY_PICKS,
  nightsOf,
  venueDays,
  voyagerPicks,
} from "@/features/planner/lib/picks";
import { planCost } from "@/features/planner/lib/plan";
import {
  MAX_GENERATIONS,
  type OptionSection,
  type TripOptions,
} from "@/features/planner/types";
import { useTripWeather } from "@/queries/trip";

import { itineraryToPlan } from "../lib/plan";
import type { Itinerary } from "../types";
import { EditableItinerary } from "./editor/EditableItinerary";

const TAB =
  "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-ink-soft outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-ocean-700 data-[state=active]:text-ocean-800";

const count = (section?: OptionSection<unknown>) =>
  section && section.items.length > 0 ? (
    <span className="rounded-full bg-paper-deep px-1.5 text-xs tabular-nums">
      {section.items.length}
    </span>
  ) : null;

const isoDay = (iso: string) => iso.slice(0, 10);

/**
 * A saved trip with everything its review had: photos, weather, the hotel
 * Voyager chose, day route maps and the options it was planned from. The
 * days are the traveler's to reshape.
 */
export function SavedTripView({
  itinerary,
  options,
}: {
  itinerary: Itinerary;
  options: TripOptions;
}) {
  const context = itinerary.context!;
  const { trip } = itinerary;
  const plan = useMemo(() => itineraryToPlan(itinerary), [itinerary]);
  const venues = useMemo(() => allVenues(options), [options]);
  const days = useMemo(() => venueDays(plan, options), [plan, options]);
  const voyager = useMemo(() => voyagerPicks(plan, options), [plan, options]);

  // Fresh weather for the dates; the snapshot from planning time is a fallback.
  const live = useTripWeather(trip._id);
  const weather =
    live.data?.status === "ok" ? live.data : (options.weather ?? undefined);

  const startDate = isoDay(trip.startDate);
  const endDate = isoDay(trip.endDate);
  const nights = nightsOf({ startDate, endDate });
  const stayHotel = voyager.hotelId
    ? options.hotels.items.find((h) => h.id === voyager.hotelId)
    : undefined;

  // The way there the plan was built around (trips saved since travel options).
  const chosenTravel = options.travel?.items.find(
    (o) => o.id === options.travel?.chosenId,
  );

  const heroPhoto =
    options.places.items.find(
      (p) => voyager.placeIds.includes(p.id) && p.photoUrl,
    )?.photoUrl ?? options.places.items.find((p) => p.photoUrl)?.photoUrl;

  const picking: PickingProps = {
    picks: context.picks ?? EMPTY_PICKS,
    voyager,
    days,
    onToggle: () => undefined,
    readOnly: true,
  };

  const sources = [
    ...new Set(
      [
        ...options.hotels.items,
        ...options.restaurants.items,
        ...options.places.items,
        ...options.flights.items,
      ].map((item) => SOURCE_LABEL(item.source)),
    ),
  ];

  return (
    <div className="space-y-8">
      <TripHero
        plan={plan}
        photoUrl={heroPhoto}
        startDate={startDate}
        endDate={endDate}
        travelers={trip.totalTravelers}
        currency={context.currency}
        activitiesCost={planCost(plan)}
        travelCost={chosenTravel?.fareHigh}
        travelTitle={chosenTravel?.title}
        journey={options.journey}
        budget={null}
        weather={weather}
        generations={0}
        maxGenerations={MAX_GENERATIONS}
        eyebrow="Your trip · planned with Voyager"
      />

      <Tabs.Root defaultValue="itinerary" className="min-w-0">
        <Tabs.List
          aria-label="Trip sections"
          className="-mx-6 mb-6 flex overflow-x-auto border-b border-line px-6 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <Tabs.Trigger value="itinerary" className={TAB}>
            Itinerary
          </Tabs.Trigger>
          <Tabs.Trigger value="map" className={TAB}>
            Map
          </Tabs.Trigger>
          <Tabs.Trigger value="stay" className={TAB}>
            Where to stay {count(options.hotels)}
          </Tabs.Trigger>
          <Tabs.Trigger value="eat" className={TAB}>
            Where to eat {count(options.restaurants)}
          </Tabs.Trigger>
          <Tabs.Trigger value="do" className={TAB}>
            Things to do {count(options.places)}
          </Tabs.Trigger>
          <Tabs.Trigger value="flights" className={TAB}>
            Flights {count(options.flights)}
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="itinerary" className="space-y-8 outline-none">
          {weather && <WeatherStrip outlook={weather} />}

          {plan.stay && (
            <section
              aria-label="Where you're staying"
              className="flex flex-col overflow-hidden rounded-2xl border border-sunset-200 bg-sunset-50/60 sm:flex-row"
            >
              <VenuePhoto
                src={stayHotel?.photoUrl}
                kind="hotel"
                className="aspect-[16/9] w-full sm:aspect-auto sm:w-48"
              />
              <div className="flex-1 p-4 sm:p-5">
                <p className="eyebrow inline-flex items-center gap-1.5 text-ocean-700">
                  <Sparkles className="size-3.5" aria-hidden /> Your base
                </p>
                <h2 className="heading-3 mt-1">{plan.stay.name}</h2>
                <p className="mt-1 text-ink-soft">{plan.stay.reason}</p>
                {stayHotel?.mapsUrl && (
                  <a
                    href={stayHotel.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-sm font-semibold text-ocean-700 underline-offset-4 hover:underline"
                  >
                    Open in Maps
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </div>
            </section>
          )}

          <EditableItinerary
            itinerary={itinerary}
            venues={venues}
            weather={weather}
            base={stayHotel && { ...stayHotel, kind: "hotel" }}
          />
        </Tabs.Content>

        <Tabs.Content value="map" className="outline-none">
          <MapPanel
            venues={venues}
            picks={picking.picks}
            voyager={voyager}
            days={days}
          />
        </Tabs.Content>
        <Tabs.Content value="stay" className="outline-none">
          <HotelsPanel
            section={options.hotels}
            picking={picking}
            currency={context.currency}
            nights={nights}
            local={options.local}
          />
        </Tabs.Content>
        <Tabs.Content value="eat" className="outline-none">
          <RestaurantsPanel section={options.restaurants} picking={picking} />
        </Tabs.Content>
        <Tabs.Content value="do" className="outline-none">
          <PlacesPanel section={options.places} picking={picking} />
        </Tabs.Content>
        <Tabs.Content value="flights" className="outline-none">
          <FlightsPanel section={options.flights} />
        </Tabs.Content>

        <p className="caption mt-6">
          {sources.length > 0 &&
            `Options from ${sources.join(", ")}, as found when you planned. `}
          Prices and opening times change, so check before you go. Voyager never
          books anything for you.
        </p>
      </Tabs.Root>
    </div>
  );
}
