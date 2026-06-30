import { StaticImageData } from "next/image";

export interface PassportHero {
  name: string;

  username: string;

  avatar: StaticImageData;

  passportNumber: string;

  memberSince: string;

  bio: string;
}

export interface PassportStat {
  label: string;

  value: string;

  icon: string;
}

export interface Achievement {
  id: string;

  title: string;

  description: string;

  unlocked: boolean;

  icon: string;
}

export interface CountryStamp {
  id: string;

  country: string;

  image: StaticImageData;

  trips: number;
}

export interface TravelMilestone {
  id: string;

  year: string;

  title: string;

  description: string;
}

export interface ConnectedService {
  id: string;

  name: string;

  connected: boolean;

  logo: string;
}

export interface UserPreference {
  title: string;

  value: string;
}

export interface ExportOption {
  title: string;

  description: string;
}

export interface JourneyEnding {
  title: string;

  description: string;
}

export interface ProfileResponse {
  hero: PassportHero;

  stats: PassportStat[];

  achievements: Achievement[];

  countries: CountryStamp[];

  timeline: TravelMilestone[];

  services: ConnectedService[];

  preferences: UserPreference[];

  exports: ExportOption[];

  ending: JourneyEnding;
}
