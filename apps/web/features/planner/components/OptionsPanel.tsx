"use client";

import {
  Check,
  ExternalLink,
  Info,
  MapPin,
  PlaneTakeoff,
  Plus,
  Sparkles,
  Star,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { formatMoney, inLocal } from "@/features/trip/lib/itinerary";
import { cn } from "@/lib/utils";

import { isPicked, type Venue } from "../lib/picks";
import { FAR_FROM_CENTRE_KM } from "../lib/plan";
import type {
  FlightOption,
  HotelOption,
  OptionSection,
  PlaceOption,
  PlanPicks,
  RestaurantOption,
  LocalCurrency,
} from "../types";
import { VenuePhoto } from "./VenuePhoto";

export const SOURCE_LABEL = (source: string) => {
  const s = source.toLowerCase();

  if (s.includes("google")) return "Google";
  if (s.includes("foursquare")) return "Foursquare";
  if (s.includes("tripadvisor")) return "Tripadvisor";
  if (s.includes("amadeus")) return "Amadeus";
  if (s.includes("aviationstack")) return "Aviationstack";

  return source;
};

const PRICE_LABEL = ["Free", "Budget", "Mid-range", "Upscale", "Fine dining"];

/** Google types read like code ("tourist_attraction"); keep the useful ones. */
const GENERIC_TYPES = new Set([
  "point_of_interest",
  "establishment",
  "tourist_attraction",
  "food",
  "store",
]);

export function prettyTypes(types?: string[]): string[] {
  return (types ?? [])
    .filter((t) => !GENERIC_TYPES.has(t))
    .map((t) => t.replace(/_/g, " "))
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .slice(0, 3);
}

export function Rating({ rating, count }: { rating?: number; count?: number }) {
  if (!rating) return null;

  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      <Star className="size-4 fill-gold text-gold" aria-hidden />
      {rating.toFixed(1)}
      <span className="sr-only"> out of 5</span>
      {count ? (
        <span className="font-normal text-ink-soft">
          ({count.toLocaleString()}
          <span className="sr-only"> reviews</span>)
        </span>
      ) : null}
    </span>
  );
}

/** Shared state every venue panel needs. */
export interface PickingProps {
  picks: PlanPicks;
  voyager: PlanPicks;
  /** Day numbers on which the current plan visits each venue id. */
  days: Map<string, number[]>;
  onToggle: (kind: Venue["kind"], id: string) => void;
  /** A saved trip: show picks, but nothing can be changed. */
  readOnly?: boolean;
}

function VenueCard({
  venue,
  picking,
  meta,
  footer,
}: {
  venue: Venue;
  picking: PickingProps;
  meta?: ReactNode;
  footer?: ReactNode;
}) {
  const picked = isPicked(picking.picks, venue.kind, venue.id);
  const voyagers = isPicked(picking.voyager, venue.kind, venue.id);
  const days = picking.days.get(venue.id);
  const pickLabel = venue.kind === "hotel" ? "Stay here" : "Add to my picks";

  return (
    <li>
      <article
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-[box-shadow,border-color,transform] duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-card",
          picked ? "border-ocean-600 ring-2 ring-ocean-600/25" : "border-line",
        )}
      >
        <div className="relative aspect-[3/2] overflow-hidden bg-paper-deep">
          <VenuePhoto
            src={venue.photoUrl}
            kind={venue.kind}
            className="size-full transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
          />
          <div className="absolute inset-x-0 top-0 flex flex-wrap gap-1.5 p-2.5">
            {voyagers && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sunset-600 px-2.5 py-1 text-xs font-semibold text-white shadow-soft">
                <Sparkles className="size-3.5" aria-hidden />
                Voyager&rsquo;s pick
              </span>
            )}
            {days?.length ? (
              <span className="rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-soft">
                In plan · Day {days.join(", ")}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-lg font-semibold leading-snug">
            {venue.name}
          </h3>
          {meta}
          <div className="mt-auto flex items-center gap-2 pt-4">
            {picking.readOnly ? (
              picked && (
                <span className="inline-flex flex-1 items-center gap-1.5 text-sm font-semibold text-ocean-700">
                  <Check className="size-4" aria-hidden />
                  {venue.kind === "hotel" ? "Your stay" : "Your pick"}
                </span>
              )
            ) : (
              <Button
                size="sm"
                variant={picked ? "default" : "outline"}
                aria-pressed={picked}
                onClick={() => picking.onToggle(venue.kind, venue.id)}
                className="flex-1"
              >
                {picked ? <Check /> : <Plus />}
                {picked
                  ? venue.kind === "hotel"
                    ? "Your stay"
                    : "Picked"
                  : pickLabel}
              </Button>
            )}
            {venue.mapsUrl && (
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="text-ink-soft"
              >
                <a
                  href={venue.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MapPin />
                  Map
                  <span className="sr-only">
                    {" "}
                    for {venue.name} (opens in a new tab)
                  </span>
                </a>
              </Button>
            )}
          </div>
          {footer}
        </div>
      </article>
    </li>
  );
}

function Chips({ items }: { items?: string[] }) {
  if (!items?.length) return null;

  return (
    <ul className="mt-2.5 flex flex-wrap gap-1.5">
      {items.slice(0, 3).map((item) => (
        <li
          key={item}
          className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs font-medium text-ink-soft"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function LinkButtons({ links }: { links?: { label: string; url: string }[] }) {
  if (!links?.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link) => (
        <Button key={link.url} asChild variant="outline" size="sm">
          <a href={link.url} target="_blank" rel="noopener noreferrer">
            {link.label}
            <ExternalLink aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Button>
      ))}
    </div>
  );
}

/**
 * One section of live options. Every state is explained, never left blank:
 * unavailable and empty sections say why and, where possible, where to look.
 */
function Section<T>({
  section,
  children,
}: {
  section: OptionSection<T>;
  children: (items: T[]) => ReactNode;
}) {
  if (section.status === "ok" && section.items.length > 0) {
    return <>{children(section.items)}</>;
  }

  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-6">
      <p className="flex items-start gap-2.5 text-ink-soft">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {section.note ?? "Nothing to show here yet."}
      </p>
      <div className="mt-4">
        <LinkButtons links={section.links} />
      </div>
    </div>
  );
}

type SortKey = "suggested" | "rating" | "price";

function SortChips({
  value,
  onChange,
  withPrice,
}: {
  value: SortKey;
  onChange: (key: SortKey) => void;
  withPrice?: boolean;
}) {
  const keys: { key: SortKey; label: string }[] = [
    { key: "suggested", label: "Suggested" },
    { key: "rating", label: "Top rated" },
    ...(withPrice ? [{ key: "price" as const, label: "Lowest price" }] : []),
  ];

  return (
    <div
      role="group"
      aria-label="Sort by"
      className="mb-4 flex flex-wrap gap-1.5"
    >
      {keys.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "rounded-full border px-3 py-1 text-sm font-semibold outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            value === key
              ? "border-ocean-700 bg-ocean-700 text-white"
              : "border-line-strong text-ink-soft hover:bg-paper-deep hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function sortVenues<T extends { id: string; rating?: number }>(
  items: T[],
  key: SortKey,
  voyagerIds: string[],
  price?: (item: T) => number | undefined,
): T[] {
  const list = [...items];

  if (key === "rating")
    return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  if (key === "price" && price) {
    return list.sort((a, b) => (price(a) ?? Infinity) - (price(b) ?? Infinity));
  }

  // Suggested: Voyager's own choices first, then the provider's order.
  return list.sort(
    (a, b) =>
      Number(voyagerIds.includes(b.id)) - Number(voyagerIds.includes(a.id)),
  );
}

const grid = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

export function HotelsPanel({
  section,
  picking,
  currency,
  nights,
  local,
}: {
  section: OptionSection<HotelOption>;
  picking: PickingProps;
  currency: string;
  nights: number;
  /** The destination's currency, to show prices in local money too. */
  local?: LocalCurrency;
}) {
  const [sort, setSort] = useState<SortKey>("suggested");

  return (
    <Section section={section}>
      {(items) => (
        <>
          <SortChips value={sort} onChange={setSort} withPrice />
          <ul className={grid}>
            {sortVenues(
              items,
              sort,
              picking.voyager.hotelId ? [picking.voyager.hotelId] : [],
              (h) => h.nightlyPrice,
            ).map((hotel) => (
              <VenueCard
                key={hotel.id}
                venue={{ ...hotel, kind: "hotel" }}
                picking={picking}
                meta={
                  <>
                    {hotel.category && hotel.category !== "hotel" && (
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-lagoon-700">
                        {hotel.category === "hostel"
                          ? "Hostel"
                          : "Guest house / homestay"}
                      </p>
                    )}
                    <div className="mt-1.5">
                      <Rating rating={hotel.rating} count={hotel.reviewCount} />
                    </div>
                    {hotel.centreKm !== undefined && (
                      <p
                        className={cn(
                          "mt-1 inline-flex items-center gap-1 text-xs",
                          hotel.centreKm > FAR_FROM_CENTRE_KM
                            ? "font-semibold text-sunset-700"
                            : "text-ink-soft",
                        )}
                      >
                        <MapPin className="size-3" aria-hidden />
                        {hotel.centreKm} km from the centre
                        {hotel.centreKm > FAR_FROM_CENTRE_KM &&
                          ": add daily travel"}
                      </p>
                    )}
                    {hotel.nightlyPrice ? (
                      <p className="mt-3 text-sm">
                        <span className="font-display text-xl font-semibold">
                          {formatMoney(hotel.nightlyPrice, currency)}
                        </span>{" "}
                        <span className="text-ink-soft">
                          a night{inLocal(hotel.nightlyPrice, local)}
                        </span>
                        <span className="block text-ink-soft">
                          about{" "}
                          {formatMoney(hotel.nightlyPrice * nights, currency)}{" "}
                          for {nights} {nights === 1 ? "night" : "nights"}
                          {hotel.priceConverted && hotel.priceDisplay
                            ? `, converted from ${hotel.priceDisplay}`
                            : ", as listed"}
                        </span>
                      </p>
                    ) : hotel.priceDisplay ? (
                      <p className="mt-3 text-sm">
                        <span className="font-semibold">
                          {hotel.priceDisplay}
                        </span>{" "}
                        <span className="text-ink-soft">
                          a night, as listed
                        </span>
                      </p>
                    ) : (
                      <p className="mt-3 text-sm text-ink-soft">
                        Price not listed. Often cheaper than hotels: call or
                        check before you go.
                      </p>
                    )}
                  </>
                }
              />
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}

export function RestaurantsPanel({
  section,
  picking,
}: {
  section: OptionSection<RestaurantOption>;
  picking: PickingProps;
}) {
  const [sort, setSort] = useState<SortKey>("suggested");

  return (
    <Section section={section}>
      {(items) => (
        <>
          <SortChips value={sort} onChange={setSort} />
          <ul className={grid}>
            {sortVenues(items, sort, picking.voyager.restaurantIds).map(
              (place) => (
                <VenueCard
                  key={place.id}
                  venue={{ ...place, kind: "restaurant" }}
                  picking={picking}
                  meta={
                    <>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Rating
                          rating={place.rating}
                          count={place.reviewCount}
                        />
                        {place.priceLevel !== undefined &&
                        place.priceLevel > 0 ? (
                          <span className="text-sm text-ink-soft">
                            <span className="font-semibold text-foreground">
                              {"$".repeat(place.priceLevel)}
                            </span>
                            <span className="text-ink-mute">
                              {"$".repeat(Math.max(0, 4 - place.priceLevel))}
                            </span>{" "}
                            {PRICE_LABEL[place.priceLevel]}
                          </span>
                        ) : null}
                      </div>
                      <Chips items={place.cuisines} />
                    </>
                  }
                />
              ),
            )}
          </ul>
        </>
      )}
    </Section>
  );
}

export function PlacesPanel({
  section,
  picking,
}: {
  section: OptionSection<PlaceOption>;
  picking: PickingProps;
}) {
  const [sort, setSort] = useState<SortKey>("suggested");

  return (
    <Section section={section}>
      {(items) => (
        <>
          <SortChips value={sort} onChange={setSort} />
          <ul className={grid}>
            {sortVenues(items, sort, picking.voyager.placeIds).map((place) => (
              <VenueCard
                key={place.id}
                venue={{ ...place, kind: "place" }}
                picking={picking}
                meta={
                  <>
                    <div className="mt-1.5">
                      <Rating rating={place.rating} count={place.reviewCount} />
                    </div>
                    <Chips items={prettyTypes(place.types)} />
                  </>
                }
              />
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}

/** "PT7H30M" -> "7h 30m" */
function duration(iso?: string) {
  const match = iso && /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(iso);

  if (!match) return null;

  return [match[1] && `${match[1]}h`, match[2] && `${match[2]}m`]
    .filter(Boolean)
    .join(" ");
}

/** "2026-11-20T08:15" -> "08:15" */
const timeOf = (iso?: string) => /T(\d{2}:\d{2})/.exec(iso ?? "")?.[1];

export function FlightsPanel({
  section,
}: {
  section: OptionSection<FlightOption>;
}) {
  return (
    <Section section={section}>
      {(items) => (
        <div className="space-y-4">
          {section.note && (
            <p className="flex items-start gap-2.5 text-sm text-ink-soft">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              {section.note}
            </p>
          )}
          <LinkButtons links={section.links} />
          <ul className="space-y-3">
            {items.map((flight) => {
              const departs = timeOf(flight.departureAt);
              const arrives = timeOf(flight.arrivalAt);

              return (
                <li key={flight.id}>
                  <article className="rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                        <PlaneTakeoff
                          className="size-4 text-ocean-600"
                          aria-hidden
                        />
                        {flight.airline ?? "Flight"}
                      </span>
                      {flight.flightNumber && (
                        <span>{flight.flightNumber}</span>
                      )}
                      <span>
                        {flight.stops === 0
                          ? "Non-stop"
                          : `${flight.stops ?? 0} ${flight.stops === 1 ? "stop" : "stops"}`}
                      </span>
                      {duration(flight.duration) && (
                        <span>{duration(flight.duration)}</span>
                      )}
                    </p>

                    <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-3">
                      <div>
                        <p className="font-display text-2xl font-semibold tabular-nums">
                          {departs ?? "—"}
                        </p>
                        <p className="text-sm font-semibold text-ink-soft">
                          {flight.origin}
                        </p>
                      </div>
                      <div aria-hidden className="relative h-px bg-line-strong">
                        <span className="absolute -top-1 left-0 size-2 rounded-full bg-ocean-500" />
                        <PlaneTakeoff className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 bg-card px-0.5 text-ocean-600" />
                        <span className="absolute -top-1 right-0 size-2 rounded-full bg-sunset-500" />
                      </div>
                      <div className="text-right">
                        <p className="font-display text-2xl font-semibold tabular-nums">
                          {arrives ?? "—"}
                        </p>
                        <p className="text-sm font-semibold text-ink-soft">
                          {flight.destination}
                        </p>
                      </div>
                    </div>
                    {!flight.duration && departs ? (
                      <p className="caption mt-2 text-center">
                        Local time at each airport
                      </p>
                    ) : null}

                    {flight.price ? (
                      <p className="mt-3 font-display text-xl">
                        {formatMoney(flight.price, flight.currency ?? "USD")}
                      </p>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Section>
  );
}
