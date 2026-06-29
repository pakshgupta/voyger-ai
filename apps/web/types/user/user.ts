import { UserPreferences } from "./preferences";

export interface User {
  id: string;

  firstName: string;

  lastName: string;

  email: string;

  avatar?: string;

  phone?: string;

  country?: string;

  city?: string;

  bio?: string;

  preferences: UserPreferences;

  statistics: {
    totalTrips: number;

    countriesVisited: number;

    memoriesCollected: number;

    travelDays: number;
  };

  createdAt: string;

  updatedAt: string;
}
