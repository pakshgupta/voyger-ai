export interface PlaceSearchRequest {
  query: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  type?: string;
  openNow?: boolean;
  maxResults?: number;
}

export interface PlaceResult {
  id: string;
  name: string;
  formattedAddress?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  types?: string[];
  businessStatus?: string;
  source: string;
  raw?: unknown;
}

export interface PlaceSearchResponse {
  places: PlaceResult[];
  provider: string;
}

export interface PlacesProvider {
  search(request: PlaceSearchRequest): Promise<PlaceSearchResponse>;
}
