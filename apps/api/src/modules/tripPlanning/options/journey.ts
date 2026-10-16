import { placePosition } from './trip-weather';

/** How the traveler gets to the destination, as chosen in the planner. */
export type TravelMode = 'flight' | 'train' | 'bus' | 'own_vehicle' | 'unsure';

/** Where they'll sleep. "none": day trips, or staying with friends/family. */
export type StayType = 'hotel' | 'budget' | 'none';

/**
 * Distances are straight-line ("as the crow flies"). Road distance varies too
 * much to guess (Dehradun to Mussoorie is 15 km straight but about 35 km of
 * hill road), so the planner, which knows the region, estimates the road.
 */

/** Beyond this, "not sure" travelers get flight options too. */
export const FLIGHT_WORTHWHILE_KM = 300;

/** Close enough to go back home each night. */
export const DAY_TRIP_KM = 60;

export interface Journey {
  from: string;
  to: string;
  mode: TravelMode;
  /** Straight-line distance, rounded; null when a place wasn't found. */
  straightKm: number | null;
}

/** Great-circle distance in km. */
export function haversineKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Rounds a distance to something honest for an estimate. */
export function roundKm(km: number): number {
  if (km < 20) return Math.max(1, Math.round(km));
  if (km < 200) return Math.round(km / 5) * 5;
  return Math.round(km / 10) * 10;
}

export async function journeyFor(
  origin: string | undefined,
  destination: string,
  mode: TravelMode,
): Promise<Journey | undefined> {
  if (!origin?.trim()) return undefined;

  try {
    const [from, to] = await Promise.all([
      placePosition(origin),
      placePosition(destination),
    ]);

    return {
      from: origin,
      to: destination,
      mode,
      straightKm: from && to ? roundKm(haversineKm(from, to)) : null,
    };
  } catch {
    return { from: origin, to: destination, mode, straightKm: null };
  }
}

/** Whether to look for flights at all. */
export function wantsFlights(
  mode: TravelMode,
  straightKm: number | null,
): boolean {
  if (mode === 'flight') return true;
  if (mode !== 'unsure') return false;
  return straightKm === null || straightKm >= FLIGHT_WORTHWHILE_KM;
}

/** Roads wind; straight-line distance undercounts them by about this much. */
const ROAD_FACTOR = 1.3;

/** Rough door-to-door speeds over land, stops included (km/h). */
const SPEED_KMH: Partial<Record<TravelMode, number>> = {
  train: 50,
  bus: 40,
  own_vehicle: 50,
};

/**
 * About how many hours the journey takes one way over land, or null for
 * flights and unknown distances (or modes) where it can't be guessed.
 */
export function journeyHours(
  mode: TravelMode,
  straightKm: number | null,
): number | null {
  const speed = SPEED_KMH[mode];
  if (!speed || straightKm === null) return null;

  return Math.max(1, Math.round((straightKm * ROAD_FACTOR) / speed));
}
