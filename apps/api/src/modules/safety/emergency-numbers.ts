/**
 * Emergency numbers by country (ISO 3166-1 alpha-2). Curated by hand, never
 * generated: a wrong number here is worse than none. Countries not listed get
 * an honest fallback instead of a guess. Review this list when adding
 * countries; numbers do change (India moved to 112 as one number for all).
 */

export interface EmergencyNumber {
  /** What it's for, in plain words. */
  label: string;
  number: string;
  /** The one to remember if only one. */
  primary?: boolean;
}

export interface CountryEmergency {
  country: string;
  numbers: EmergencyNumber[];
  /** Anything a traveler should know about calling. */
  notes?: string[];
}

const n = (label: string, number: string, primary = false): EmergencyNumber =>
  primary ? { label, number, primary } : { label, number };

/** 112 is the EU-wide number; most also keep national ones. */
const eu = (country: string, extra: EmergencyNumber[] = []) => ({
  country,
  numbers: [n('All emergencies', '112', true), ...extra],
});

export const EMERGENCY_NUMBERS: Record<string, CountryEmergency> = {
  IN: {
    country: 'India',
    numbers: [
      n('All emergencies (police, fire, ambulance)', '112', true),
      n('Police', '100'),
      n('Ambulance', '108'),
      n('Fire', '101'),
      n('Women helpline', '1091'),
      n('Tourist helpline (multilingual, Ministry of Tourism)', '1363'),
      n('Child helpline', '1098'),
      n('National Highway helpline (NHAI)', '1033'),
    ],
    notes: [
      '108 ambulances are free in most states.',
      'In the hills, roads can close after rain or landslides: check with your stay or the local police before setting out.',
    ],
  },
  NP: {
    country: 'Nepal',
    numbers: [
      n('Police', '100', true),
      n('Ambulance', '102'),
      n('Fire', '101'),
      n('Tourist police', '1144'),
    ],
  },
  BT: {
    country: 'Bhutan',
    numbers: [
      n('Police', '113', true),
      n('Ambulance', '112'),
      n('Fire', '110'),
    ],
  },
  LK: {
    country: 'Sri Lanka',
    numbers: [
      n('Police', '119', true),
      n('Ambulance (Suwa Seriya, free)', '1990'),
      n('Fire', '110'),
      n('Tourist police', '1912'),
    ],
  },
  MV: {
    country: 'Maldives',
    numbers: [
      n('Police', '119', true),
      n('Ambulance', '102'),
      n('Fire', '118'),
    ],
  },
  BD: { country: 'Bangladesh', numbers: [n('All emergencies', '999', true)] },
  AE: {
    country: 'United Arab Emirates',
    numbers: [
      n('Police', '999', true),
      n('Ambulance', '998'),
      n('Fire', '997'),
    ],
  },
  QA: { country: 'Qatar', numbers: [n('All emergencies', '999', true)] },
  OM: { country: 'Oman', numbers: [n('All emergencies', '9999', true)] },
  BH: { country: 'Bahrain', numbers: [n('All emergencies', '999', true)] },
  KW: { country: 'Kuwait', numbers: [n('All emergencies', '112', true)] },
  SA: {
    country: 'Saudi Arabia',
    numbers: [
      n('All emergencies (main cities)', '911', true),
      n('Police', '999'),
      n('Ambulance', '997'),
      n('Fire', '998'),
    ],
  },
  TH: {
    country: 'Thailand',
    numbers: [
      n('Tourist police (English)', '1155', true),
      n('Police', '191'),
      n('Ambulance', '1669'),
      n('Fire', '199'),
    ],
  },
  SG: {
    country: 'Singapore',
    numbers: [n('Police', '999', true), n('Ambulance and fire', '995')],
  },
  MY: {
    country: 'Malaysia',
    numbers: [n('All emergencies', '999', true), n('From a mobile', '112')],
  },
  ID: {
    country: 'Indonesia',
    numbers: [
      n('All emergencies', '112', true),
      n('Police', '110'),
      n('Ambulance', '118'),
      n('Fire', '113'),
    ],
  },
  VN: {
    country: 'Vietnam',
    numbers: [
      n('Police', '113', true),
      n('Ambulance', '115'),
      n('Fire', '114'),
    ],
  },
  KH: {
    country: 'Cambodia',
    numbers: [
      n('Police', '117', true),
      n('Ambulance', '119'),
      n('Fire', '118'),
    ],
  },
  PH: { country: 'Philippines', numbers: [n('All emergencies', '911', true)] },
  JP: {
    country: 'Japan',
    numbers: [n('Police', '110', true), n('Ambulance and fire', '119')],
  },
  KR: {
    country: 'South Korea',
    numbers: [
      n('Police', '112', true),
      n('Ambulance and fire', '119'),
      n('Tourist helpline (English)', '1330'),
    ],
  },
  CN: {
    country: 'China',
    numbers: [
      n('Police', '110', true),
      n('Ambulance', '120'),
      n('Fire', '119'),
    ],
  },
  HK: { country: 'Hong Kong', numbers: [n('All emergencies', '999', true)] },
  GB: {
    country: 'United Kingdom',
    numbers: [
      n('All emergencies', '999', true),
      n('Also works', '112'),
      n('Non-emergency medical advice (NHS)', '111'),
    ],
  },
  IE: {
    country: 'Ireland',
    numbers: [n('All emergencies', '112', true), n('Also works', '999')],
  },
  FR: eu('France', [
    n('Ambulance (SAMU)', '15'),
    n('Police', '17'),
    n('Fire', '18'),
  ]),
  DE: eu('Germany', [n('Police', '110')]),
  IT: eu('Italy'),
  ES: eu('Spain'),
  PT: eu('Portugal'),
  NL: eu('Netherlands'),
  BE: eu('Belgium'),
  AT: eu('Austria'),
  GR: eu('Greece', [n('Tourist police', '1571')]),
  CZ: eu('Czechia'),
  HU: eu('Hungary'),
  PL: eu('Poland'),
  DK: eu('Denmark'),
  SE: eu('Sweden'),
  FI: eu('Finland'),
  HR: eu('Croatia'),
  CH: {
    country: 'Switzerland',
    numbers: [
      n('All emergencies', '112', true),
      n('Police', '117'),
      n('Ambulance', '144'),
      n('Fire', '118'),
    ],
  },
  NO: {
    country: 'Norway',
    numbers: [
      n('Police', '112', true),
      n('Ambulance', '113'),
      n('Fire', '110'),
    ],
  },
  IS: { country: 'Iceland', numbers: [n('All emergencies', '112', true)] },
  TR: { country: 'Türkiye', numbers: [n('All emergencies', '112', true)] },
  RU: { country: 'Russia', numbers: [n('All emergencies', '112', true)] },
  GE: { country: 'Georgia', numbers: [n('All emergencies', '112', true)] },
  AZ: {
    country: 'Azerbaijan',
    numbers: [
      n('All emergencies', '112', true),
      n('Police', '102'),
      n('Ambulance', '103'),
      n('Fire', '101'),
    ],
  },
  KZ: {
    country: 'Kazakhstan',
    numbers: [
      n('All emergencies', '112', true),
      n('Police', '102'),
      n('Ambulance', '103'),
    ],
  },
  UZ: {
    country: 'Uzbekistan',
    numbers: [
      n('Police', '102', true),
      n('Ambulance', '103'),
      n('Fire', '101'),
    ],
  },
  EG: {
    country: 'Egypt',
    numbers: [
      n('Police', '122', true),
      n('Ambulance', '123'),
      n('Fire', '180'),
      n('Tourist police', '126'),
    ],
  },
  MA: {
    country: 'Morocco',
    numbers: [
      n('Police (cities)', '19', true),
      n('Gendarmerie (outside cities)', '177'),
      n('Ambulance and fire', '15'),
    ],
  },
  KE: {
    country: 'Kenya',
    numbers: [n('All emergencies', '999', true), n('Also works', '112')],
  },
  ZA: {
    country: 'South Africa',
    numbers: [
      n('Police', '10111', true),
      n('Ambulance', '10177'),
      n('From a mobile', '112'),
    ],
  },
  MU: {
    country: 'Mauritius',
    numbers: [
      n('Police', '999', true),
      n('Ambulance (SAMU)', '114'),
      n('Fire', '115'),
    ],
  },
  SC: { country: 'Seychelles', numbers: [n('All emergencies', '999', true)] },
  US: {
    country: 'United States',
    numbers: [n('All emergencies', '911', true)],
  },
  CA: { country: 'Canada', numbers: [n('All emergencies', '911', true)] },
  AU: {
    country: 'Australia',
    numbers: [n('All emergencies', '000', true), n('From a mobile', '112')],
  },
  NZ: { country: 'New Zealand', numbers: [n('All emergencies', '111', true)] },
};

/** When a country isn't on the list: say so, rather than guess. */
export function emergencyFor(countryCode: string | null): {
  known: boolean;
  country: string | null;
  numbers: EmergencyNumber[];
  notes: string[];
} {
  const entry = countryCode
    ? EMERGENCY_NUMBERS[countryCode.toUpperCase()]
    : undefined;

  if (entry) {
    return {
      known: true,
      country: entry.country,
      numbers: entry.numbers,
      notes: entry.notes ?? [],
    };
  }

  return {
    known: false,
    country: null,
    numbers: [
      n('Try first from a mobile phone (works in many countries)', '112', true),
    ],
    notes: [
      "Voyager doesn't have checked emergency numbers for this country yet. Ask your stay for the local numbers when you arrive and save them in your phone.",
    ],
  };
}
