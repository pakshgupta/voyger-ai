import { exchangeRate } from './fx';
import { destinationCountry } from './trip-weather';

/**
 * Countries using the currencies the ECB publishes reference rates for (the
 * rates we convert with). Others are left out on purpose: without a rate we
 * show no local amount rather than a guessed one.
 */
const EURO = [
  'AD',
  'AT',
  'BE',
  'BG',
  'CY',
  'DE',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MC',
  'ME',
  'MT',
  'NL',
  'PT',
  'SI',
  'SK',
  'SM',
  'VA',
  'XK',
];

const DOLLAR = [
  'US',
  'PR',
  'EC',
  'SV',
  'PA',
  'TL',
  'FM',
  'MH',
  'PW',
  'GU',
  'VI',
];

const COUNTRY_CURRENCY: Record<string, string> = {
  ...Object.fromEntries(EURO.map((c) => [c, 'EUR'])),
  ...Object.fromEntries(DOLLAR.map((c) => [c, 'USD'])),
  AU: 'AUD',
  BR: 'BRL',
  CA: 'CAD',
  CH: 'CHF',
  LI: 'CHF',
  CN: 'CNY',
  CZ: 'CZK',
  DK: 'DKK',
  GL: 'DKK',
  FO: 'DKK',
  GB: 'GBP',
  IM: 'GBP',
  JE: 'GBP',
  GG: 'GBP',
  HK: 'HKD',
  HU: 'HUF',
  ID: 'IDR',
  IL: 'ILS',
  IN: 'INR',
  BT: 'INR',
  IS: 'ISK',
  JP: 'JPY',
  KR: 'KRW',
  MX: 'MXN',
  MY: 'MYR',
  NO: 'NOK',
  NZ: 'NZD',
  PH: 'PHP',
  PL: 'PLN',
  RO: 'RON',
  SE: 'SEK',
  SG: 'SGD',
  TH: 'THB',
  TR: 'TRY',
  ZA: 'ZAR',
};

export function currencyOfCountry(country: string | null | undefined) {
  return country ? COUNTRY_CURRENCY[country.toUpperCase()] : undefined;
}

export interface LocalCurrency {
  /** The destination's currency, e.g. "JPY". */
  currency: string;
  /** How much of it one unit of the trip currency buys (ECB rate). */
  rate: number;
}

/**
 * The destination's own currency and today's rate from the trip currency,
 * when it differs and a rate is published. Never throws.
 */
export async function localCurrencyFor(
  destination: string,
  tripCurrency: string,
): Promise<LocalCurrency | undefined> {
  try {
    const local = currencyOfCountry(await destinationCountry(destination));
    if (!local || local === tripCurrency.toUpperCase()) return undefined;

    const rate = await exchangeRate(tripCurrency.toUpperCase(), local);
    return rate ? { currency: local, rate } : undefined;
  } catch {
    return undefined;
  }
}
