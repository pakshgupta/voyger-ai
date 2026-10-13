import type { HotelOffer } from '../hotels/hotel-provider.interface';
import type { PlaceResult } from '../places/places-provider.interface';
import type { RestaurantOffer } from '../restaurants/restaurant-provider.interface';

/**
 * Pure mapping from Tripadvisor's (large, UI-shaped) card responses to our
 * provider interfaces. Only the fields listed here are read; shapes were taken
 * from real responses of the `tripadvisor-com1` RapidAPI endpoints.
 */

export const SOURCE = 'tripadvisor';

export interface TripadvisorCard {
  cardTitle?: { string?: string };
  bubbleRating?: { rating?: number; numberReviews?: { string?: string } };
  cardLink?: {
    route?: { typedParams?: { contentId?: string | number } };
  };
  commerceInfo?: { priceForDisplay?: { string?: string } };
  primaryInfo?: { text?: string };
  secondaryInfo?: { text?: string };
  labels?: { text?: { string?: string } }[];
  cardPhoto?: TripadvisorPhoto;
  cardPhotos?: TripadvisorPhoto[];
}

interface TripadvisorPhoto {
  sizes?: { urlTemplate?: string };
}

export interface TripadvisorAutocompleteItem {
  geoId?: number;
  trackingItems?: { dataType?: string; placeType?: string; text?: string };
}

/** Place kinds that can be searched *within*; hotels, restaurants etc. cannot. */
const GEO_TYPES = [
  'CITY',
  // Some cities are typed this way (e.g. Edinburgh).
  'MUNICIPALITY',
  'TOWN',
  'VILLAGE',
  'ISLAND',
  'NEIGHBORHOOD',
  'DISTRICT',
  'REGION',
  'STATE',
  'PROVINCE',
  'COUNTY',
  'TERRITORY',
  'COUNTRY',
];

/** Kinds that are a city in everyday terms, preferred over regions. */
const CITY_TYPES = ['CITY', 'MUNICIPALITY', 'TOWN'];

export interface TripadvisorGeo {
  geoId: number;
  name: string;
}

/** The best "search inside this place" result: a real city before a district. */
export function pickGeo(
  items: TripadvisorAutocompleteItem[] | undefined,
): TripadvisorGeo | null {
  const candidates = (items ?? []).filter(
    (item) =>
      typeof item.geoId === 'number' &&
      item.trackingItems?.dataType === 'LOCATION' &&
      GEO_TYPES.includes(item.trackingItems.placeType ?? ''),
  );

  const best =
    candidates.find((c) =>
      CITY_TYPES.includes(c.trackingItems?.placeType ?? ''),
    ) ?? candidates[0];

  return best?.geoId === undefined
    ? null
    : { geoId: best.geoId, name: best.trackingItems?.text ?? '' };
}

/** "restaurants in Lisbon" / "sushi near Kyoto" -> "Lisbon" / "Kyoto". */
export function placeNameFrom(query: string): string {
  const match = /\b(?:in|near|around|at)\s+(.+)$/i.exec(query.trim());

  return (match?.[1] ?? query).trim();
}

/** "1. Hotel Da Baixa" -> "Hotel Da Baixa" (Tripadvisor prefixes the rank). */
export function cleanTitle(title: string | undefined): string | undefined {
  const cleaned = title?.replace(/^\s*\d+\.\s*/, '').trim();

  return cleaned || undefined;
}

/** "(3,460)" -> 3460 */
export function parseReviewCount(text: string | undefined): number | undefined {
  const digits = text?.replace(/[^\d]/g, '');

  return digits ? Number(digits) : undefined;
}

/** "$$ - $$$ • Asian • Thai" -> 2 (the lower bound of the price range). */
export function parsePriceLevel(info: string | undefined): number | undefined {
  const first = /^\s*(\${1,4})/.exec(info ?? '');

  return first?.[1]?.length;
}

/** "$$ - $$$ • Asian • Thai" -> ["Asian", "Thai"] */
export function parseCuisines(info: string | undefined): string[] {
  return (info ?? '')
    .split('•')
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith('$'));
}

/** Paid placements are not recommendations; callers drop them. */
export function isSponsored(card: TripadvisorCard): boolean {
  return (card.labels ?? []).some((label) =>
    /sponsored/i.test(label.text?.string ?? ''),
  );
}

/** The card's first photo at a card-friendly size. */
export function photoUrl(card: TripadvisorCard): string | undefined {
  const template = (card.cardPhoto ?? card.cardPhotos?.[0])?.sizes?.urlTemplate;

  if (!template?.startsWith('https://')) return undefined;

  return template.replace('{width}', '720').replace('{height}', '480');
}

function contentId(card: TripadvisorCard): string | undefined {
  const id = card.cardLink?.route?.typedParams?.contentId;

  return id === undefined ? undefined : String(id);
}

export function mapHotel(
  card: TripadvisorCard,
  stay: { checkInDate: string; checkOutDate: string },
): HotelOffer | null {
  const hotelId = contentId(card);
  const name = cleanTitle(card.cardTitle?.string);

  if (!hotelId || !name) return null;

  const rating = card.bubbleRating?.rating;

  return {
    hotelId,
    name,
    rating: rating === undefined ? undefined : String(rating),
    reviewCount: parseReviewCount(card.bubbleRating?.numberReviews?.string),
    photoUrl: photoUrl(card),
    // As Tripadvisor displays it (usually a per-night figure); not a quote.
    priceDisplay: card.commerceInfo?.priceForDisplay?.string,
    checkInDate: stay.checkInDate,
    checkOutDate: stay.checkOutDate,
  };
}

export function mapRestaurant(card: TripadvisorCard): RestaurantOffer | null {
  const id = contentId(card);
  const name = cleanTitle(card.cardTitle?.string);

  if (!id || !name) return null;

  const cuisines = parseCuisines(card.primaryInfo?.text);

  return {
    id,
    name,
    rating: card.bubbleRating?.rating,
    reviewCount: parseReviewCount(card.bubbleRating?.numberReviews?.string),
    priceLevel: parsePriceLevel(card.primaryInfo?.text),
    cuisines: cuisines.length ? cuisines : undefined,
    photoUrl: photoUrl(card),
    source: SOURCE,
  };
}

export function mapAttraction(card: TripadvisorCard): PlaceResult | null {
  const id = contentId(card);
  const name = cleanTitle(card.cardTitle?.string);

  if (!id || !name) return null;

  const types = [card.primaryInfo?.text, card.secondaryInfo?.text].filter(
    (t): t is string => Boolean(t),
  );

  return {
    id,
    name,
    rating: card.bubbleRating?.rating,
    userRatingCount: parseReviewCount(card.bubbleRating?.numberReviews?.string),
    types: types.length ? types : undefined,
    photoUrl: photoUrl(card),
    source: SOURCE,
  };
}
