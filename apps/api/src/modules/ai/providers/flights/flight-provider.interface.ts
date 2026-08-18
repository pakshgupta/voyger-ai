export interface FlightSearchRequest {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults?: number;
  currencyCode?: string;
  maxResults?: number;
}

export interface FlightResult {
  id: string;
  airline?: string;
  flightNumber?: string;
  origin: string;
  destination: string;
  departureAt?: string;
  arrivalAt?: string;
  duration?: string;
  stops?: number;
  price?: number;
  currency?: string;
  source: string;
  raw?: unknown;
}

export interface FlightSearchResponse {
  flights: FlightResult[];
  provider: string;
}

export interface FlightProvider {
  search(request: FlightSearchRequest): Promise<FlightSearchResponse>;
}
