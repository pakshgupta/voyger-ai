export type RouteTravelMode =
  'DRIVE' | 'WALK' | 'BICYCLE' | 'TWO_WHEELER' | 'TRANSIT';

export interface RouteWaypoint {
  latitude: number;
  longitude: number;
}

export interface RouteSearchRequest {
  origin: RouteWaypoint;
  destination: RouteWaypoint;
  intermediates?: RouteWaypoint[];
  travelMode?: RouteTravelMode;
  optimizeWaypoints?: boolean;
  departureTime?: string;
  arrivalTime?: string;
}

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  duration: string;
  polyline?: string;
  optimizedIntermediateWaypointIndices?: number[];
  legs?: Array<{
    distanceMeters: number;
    durationSeconds: number;
  }>;

  provider: string;
  raw?: unknown;
}

export interface RoutesProvider {
  calculateRoute(request: RouteSearchRequest): Promise<RouteResult>;
}
