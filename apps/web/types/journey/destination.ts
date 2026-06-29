import { CountryCode, Latitude, Longitude } from "@/types";

export interface Coordinates {
  latitude: Latitude;

  longitude: Longitude;
}

export interface Destination {
  city: string;

  state?: string;

  country: string;

  countryCode: CountryCode;

  coordinates: Coordinates;
}
