import { envValue } from 'src/config/env-value';

/**
 * Exchange rates for the planner. FreeCurrencyAPI (FREECURRENCY_API_KEY) is
 * the source; Frankfurter's ECB reference rates (free, no key) cover for it
 * when the key is missing or the call fails. Listing prices arrive in the
 * provider's currency (Tripadvisor always lists USD, whatever is requested),
 * so they're converted before being compared with a budget. When no rate is
 * available the price is simply not converted.
 */

const SYMBOLS: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₹': 'INR',
  '¥': 'JPY',
  '₩': 'KRW',
  '฿': 'THB',
};

const FREECURRENCY_URL = 'https://api.freecurrencyapi.com/v1';
const TTL_MS = 12 * 60 * 60 * 1000;
const TIMEOUT_MS = 5000;
const cache = new Map<string, { rate: number | null; at: number }>();

/** "$383 USD" -> "USD", "€120" -> "EUR"; Tripadvisor's default is USD. */
export function listedCurrency(display?: string): string {
  const code = /\b([A-Z]{3})\b/.exec(display ?? '')?.[1];

  if (code) return code;

  const symbol = Object.keys(SYMBOLS).find((s) => display?.includes(s));

  return symbol ? SYMBOLS[symbol] : 'USD';
}

async function getJson<T>(url: URL): Promise<T | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

const positive = (value: unknown) =>
  typeof value === 'number' && value > 0 ? value : null;

async function freeCurrencyRate(from: string, to: string) {
  const key = envValue('FREECURRENCY_API_KEY');
  if (!key) return null;

  const url = new URL(`${FREECURRENCY_URL}/latest`);
  url.searchParams.set('apikey', key);
  url.searchParams.set('base_currency', from);
  url.searchParams.set('currencies', to);

  const body = await getJson<{ data?: Record<string, number> }>(url);

  return positive(body?.data?.[to]);
}

async function frankfurterRate(from: string, to: string) {
  const url = new URL('https://api.frankfurter.dev/v1/latest');
  url.searchParams.set('base', from);
  url.searchParams.set('symbols', to);

  const body = await getJson<{ rates?: Record<string, number> }>(url);

  return positive(body?.rates?.[to]);
}

/** How many `to` one `from` buys, or null when no rate is available. */
export async function exchangeRate(
  from: string,
  to: string,
): Promise<number | null> {
  from = from.toUpperCase();
  to = to.toUpperCase();
  if (from === to) return 1;

  const key = `${from}:${to}`;
  const cached = cache.get(key);

  if (cached && Date.now() - cached.at < TTL_MS) return cached.rate;

  const rate =
    (await freeCurrencyRate(from, to)) ?? (await frankfurterRate(from, to));

  cache.set(key, { rate, at: Date.now() });

  return rate;
}

export interface CurrencyInfo {
  code: string;
  name: string;
  /** As written locally, e.g. "₹". */
  symbol: string;
}

/**
 * The currencies FreeCurrencyAPI covers (its free plan has 33). Used when
 * the list can't be fetched, so the planner form always has choices.
 */
export const KNOWN_CURRENCIES: CurrencyInfo[] = [
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound Sterling', symbol: '£' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'BGN', name: 'Bulgarian Lev', symbol: 'лв.' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'CZK', name: 'Czech Republic Koruna', symbol: 'Kč' },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'HRK', name: 'Croatian Kuna', symbol: 'kn' },
  { code: 'HUF', name: 'Hungarian Forint', symbol: 'Ft' },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp' },
  { code: 'ILS', name: 'Israeli New Sheqel', symbol: '₪' },
  { code: 'ISK', name: 'Icelandic Króna', symbol: 'kr' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱' },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł' },
  { code: 'RON', name: 'Romanian Leu', symbol: 'lei' },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'THB', name: 'Thai Baht', symbol: '฿' },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
];

const LIST_TTL_MS = 24 * 60 * 60 * 1000;
let listCache: { items: CurrencyInfo[]; at: number } | null = null;

/** Every currency rates are available for, INR first, then by name. */
export async function listCurrencies(): Promise<CurrencyInfo[]> {
  if (listCache && Date.now() - listCache.at < LIST_TTL_MS) {
    return listCache.items;
  }

  const key = envValue('FREECURRENCY_API_KEY');
  let items = KNOWN_CURRENCIES;

  if (key) {
    const url = new URL(`${FREECURRENCY_URL}/currencies`);
    url.searchParams.set('apikey', key);

    const body = await getJson<{
      data?: Record<
        string,
        { code?: string; name?: string; symbol_native?: string }
      >;
    }>(url);
    const fetched = Object.values(body?.data ?? {})
      .filter(
        (c): c is { code: string; name: string; symbol_native?: string } =>
          Boolean(c.code && c.name),
      )
      .map((c) => ({
        code: c.code,
        name: c.name,
        symbol: c.symbol_native ?? c.code,
      }));

    if (fetched.length) items = fetched;
  }

  const sorted = [...items].sort(
    (a, b) =>
      Number(b.code === 'INR') - Number(a.code === 'INR') ||
      a.name.localeCompare(b.name),
  );

  listCache = { items: sorted, at: Date.now() };

  return sorted;
}
