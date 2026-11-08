"use client";

import { Sparkles } from "lucide-react";
import { Tabs } from "radix-ui";
import { useMemo, useRef, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { PlannerNotesView } from "@/features/trip/components/TripSidebar";

import {
  allVenues,
  differs,
  EMPTY_PICKS,
  figures,
  mergedPicks,
  nightsOf,
  pickCount,
  togglePick,
  venueDays,
  voyagerPicks,
  type Venue,
} from "../lib/picks";
import { journeyCost, planCost, tripLength } from "../lib/plan";
import type { PlannerFormValues } from "../schema";
import {
  MAX_GENERATIONS,
  type OptionSection,
  type Plan,
  type PlanPicks,
  type PlanRunError,
  type TripOptions,
} from "../types";
import { ApprovalPanel } from "./ApprovalPanel";
import { ComparePanel } from "./ComparePanel";
import { MapPanel } from "./MapPanel";
import {
  FlightsPanel,
  HotelsPanel,
  PlacesPanel,
  RestaurantsPanel,
  SOURCE_LABEL,
  type PickingProps,
} from "./OptionsPanel";
import { PicksBar } from "./PicksBar";
import { PlanPreview } from "./PlanPreview";
import { TripHero } from "./TripHero";
import { VenuePhoto } from "./VenuePhoto";
import { WeatherStrip } from "./WeatherStrip";
import { BudgetCheck } from "./BudgetCheck";
import { TravelOptions } from "./TravelOptions";

interface PlanReviewProps {
  plan: Plan;
  options: TripOptions | null;
  /** What the current draft was rebuilt around, if anything. */
  initialPicks?: PlanPicks | null;
  /** The way there the plan is built around; null means Voyager's pick. */
  travelId?: string | null;
  form: PlannerFormValues;
  generations: number;
  busy: boolean;
  /** The last revision failed; the draft shown is the previous one. */
  revisionError?: PlanRunError;
  onApprove: () => void;
  onRequestChanges: (feedback: string) => void;
  onRebuild: (picks: PlanPicks) => void;
  onDiscard: () => void;
  /** Plans again from the form with these details changed. */
  onAdjust: (patch: Partial<PlannerFormValues>) => void;
}

type TabKey =
  "itinerary" | "map" | "stay" | "eat" | "do" | "travel" | "compare";

const TAB =
  "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-ink-soft outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-ocean-700 data-[state=active]:text-ocean-800";

const count = (section?: OptionSection<unknown>) =>
  section && section.items.length > 0 ? (
    <span className="rounded-full bg-paper-deep px-1.5 text-xs tabular-nums">
      {section.items.length}
    </span>
  ) : null;

/** Where the live options came from, for the footnote. */
function sourcesOf(options: TripOptions | null): string[] {
  if (!options) return [];

  const all = [
    ...options.hotels.items,
    ...options.restaurants.items,
    ...options.places.items,
    ...options.flights.items,
  ].map((item) => SOURCE_LABEL(item.source));

  return [...new Set(all)];
}

export function PlanReview({
  plan,
  options,
  initialPicks,
  travelId,
  form,
  generations,
  busy,
  revisionError,
  onApprove,
  onRequestChanges,
  onRebuild,
  onDiscard,
  onAdjust,
}: PlanReviewProps) {
  const [tab, setTab] = useState<TabKey>("itinerary");
  const [picks, setPicks] = useState<PlanPicks>(initialPicks ?? EMPTY_PICKS);
  const tabsRef = useRef<HTMLDivElement>(null);

  const venues = useMemo(() => allVenues(options), [options]);
  const days = useMemo(() => venueDays(plan, options), [plan, options]);
  const voyager = useMemo(() => voyagerPicks(plan, options), [plan, options]);

  const activitiesCost = planCost(plan);
  // The chosen way there carries its own (high) fare estimate, and the plan
  // leaves those legs uncosted. Older runs have only the costed legs.
  const travel = options?.travel?.items.find(
    (o) => o.id === (travelId ?? options?.travel?.chosenId),
  );
  const travelCost =
    travel?.fareHigh ??
    journeyCost(plan, options?.journey?.from ?? form.origin);
  const otherCosts = travel ? activitiesCost : activitiesCost - travelCost;
  const budget = form.budget ? Number(form.budget) : null;
  const nights = nightsOf(form);
  const canRebuild = generations < MAX_GENERATIONS;
  const changed = differs(picks, voyager);
  const sources = sourcesOf(options);

  const voyagerFigures = figures(voyager, options, nights, activitiesCost);
  const yourFigures = figures(
    mergedPicks(picks, voyager),
    options,
    nights,
    activitiesCost,
  );

  const stayHotel = voyagerFigures.hotel;
  const heroPhoto =
    options?.places.items.find(
      (p) => voyager.placeIds.includes(p.id) && p.photoUrl,
    )?.photoUrl ?? options?.places.items.find((p) => p.photoUrl)?.photoUrl;

  const notes = [
    { title: "Travel tips", items: plan.travelTips },
    { title: "Packing highlights", items: plan.packingHighlights },
  ].filter((section) => section.items.length > 0);

  const picking: PickingProps = {
    picks,
    voyager,
    days,
    onToggle: (kind: Venue["kind"], id: string) =>
      setPicks((current) => togglePick(current, kind, id)),
  };

  const goTo = (next: TabKey) => {
    setTab(next);
    tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const rebuild = () => onRebuild(picks);

  return (
    <div className="space-y-8 pb-24">
      <TripHero
        plan={plan}
        photoUrl={heroPhoto}
        startDate={form.startDate}
        endDate={form.endDate}
        travelers={form.travelers}
        currency={form.currency}
        activitiesCost={otherCosts}
        stayCost={yourFigures.stayCost}
        travelCost={travelCost}
        travelTitle={travel?.title}
        journey={options?.journey}
        budget={budget}
        weather={options?.weather}
        generations={generations}
        maxGenerations={MAX_GENERATIONS}
      />

      {budget && options && (
        <BudgetCheck
          budget={budget}
          currency={form.currency}
          startDate={form.startDate}
          days={tripLength(form)}
          nights={nights}
          travelCost={travelCost}
          activitiesCost={otherCosts}
          hotel={yourFigures.hotel}
          hotels={options.hotels.items}
          local={options.local}
          stayType={form.stayType ?? "hotel"}
          onAdjust={onAdjust}
          // Voyager's estimate applies to the stay it chose, not a swap.
          estimatedNightly={
            yourFigures.hotel?.name === plan.stay?.name
              ? plan.stay?.estimatedNightly
              : undefined
          }
          onChooseHotel={(id) => {
            if (picks.hotelId !== id) picking.onToggle("hotel", id);
          }}
        />
      )}

      {revisionError && (
        <Alert variant="warning" title="We couldn't revise the plan">
          {revisionError.message} Your previous draft is below, and you can
          still save it or try again.
        </Alert>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Tabs.Root
          ref={tabsRef}
          value={tab}
          onValueChange={(value) => setTab(value as TabKey)}
          className="min-w-0 scroll-mt-24"
        >
          <Tabs.List
            aria-label="Plan sections"
            className="-mx-6 mb-6 flex overflow-x-auto border-b border-line px-6 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            <Tabs.Trigger value="itinerary" className={TAB}>
              Itinerary
            </Tabs.Trigger>
            <Tabs.Trigger value="map" className={TAB}>
              Map
            </Tabs.Trigger>
            <Tabs.Trigger value="stay" className={TAB}>
              Where to stay {count(options?.hotels)}
            </Tabs.Trigger>
            <Tabs.Trigger value="eat" className={TAB}>
              Where to eat {count(options?.restaurants)}
            </Tabs.Trigger>
            <Tabs.Trigger value="do" className={TAB}>
              Things to do {count(options?.places)}
            </Tabs.Trigger>
            <Tabs.Trigger value="travel" className={TAB}>
              Getting there {count(options?.travel)}
            </Tabs.Trigger>
            <Tabs.Trigger value="compare" className={TAB}>
              Voyager vs you
              {pickCount(picks) > 0 && (
                <span className="rounded-full bg-sunset-600 px-1.5 text-xs text-white tabular-nums">
                  {pickCount(picks)}
                </span>
              )}
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="itinerary" className="space-y-8 outline-none">
            {options?.weather && <WeatherStrip outlook={options.weather} />}

            {plan.stay && (
              <section
                aria-label="Where Voyager suggests you stay"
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
                  <button
                    type="button"
                    onClick={() => goTo("stay")}
                    className="mt-2 text-sm font-semibold text-ocean-700 underline-offset-4 hover:underline"
                  >
                    Compare other hotels
                  </button>
                </div>
              </section>
            )}

            <PlanPreview
              plan={plan}
              startDate={form.startDate}
              currency={form.currency}
              venues={venues}
              weather={options?.weather}
              base={stayHotel && { ...stayHotel, kind: "hotel" }}
            />
          </Tabs.Content>

          <Tabs.Content value="map" className="outline-none">
            <MapPanel
              venues={venues}
              picks={picks}
              voyager={voyager}
              days={days}
            />
          </Tabs.Content>

          {options ? (
            <>
              <Tabs.Content value="stay" className="outline-none">
                <HotelsPanel
                  section={options.hotels}
                  picking={picking}
                  currency={form.currency}
                  nights={nights}
                  local={options.local}
                />
              </Tabs.Content>
              <Tabs.Content value="eat" className="outline-none">
                <RestaurantsPanel
                  section={options.restaurants}
                  picking={picking}
                />
              </Tabs.Content>
              <Tabs.Content value="do" className="outline-none">
                <PlacesPanel section={options.places} picking={picking} />
              </Tabs.Content>
              <Tabs.Content value="travel" className="space-y-6 outline-none">
                {options.travel && (
                  <TravelOptions
                    travel={options.travel}
                    currency={form.currency}
                    selectedId={travel?.id}
                  />
                )}
                {(options.flights.items.length > 0 || !options.travel) && (
                  <FlightsPanel section={options.flights} />
                )}
              </Tabs.Content>
              <Tabs.Content value="compare" className="outline-none">
                <ComparePanel
                  voyager={voyagerFigures}
                  you={yourFigures}
                  currency={form.currency}
                  budget={budget}
                  pickTotal={pickCount(picks)}
                  changed={changed}
                  canRebuild={canRebuild}
                  busy={busy}
                  onRebuild={rebuild}
                />
              </Tabs.Content>
            </>
          ) : null}

          {options && (
            <p className="caption mt-6">
              {sources.length > 0 && `Live data from ${sources.join(", ")}. `}
              Prices and availability change, so treat these as suggestions to
              compare. Voyager never books anything for you.
            </p>
          )}
        </Tabs.Root>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <ApprovalPanel
            generations={generations}
            busy={busy}
            onApprove={onApprove}
            onRequestChanges={onRequestChanges}
            onDiscard={onDiscard}
          />
          <PlannerNotesView sections={notes} />
        </aside>
      </div>

      <PicksBar
        picks={picks}
        changed={changed}
        canRebuild={canRebuild}
        busy={busy}
        onCompare={() => goTo("compare")}
        onRebuild={rebuild}
        onClear={() => setPicks(EMPTY_PICKS)}
      />
    </div>
  );
}
