/**
 * Listing prices arrive in the provider's currency (Tripadvisor always lists
 * USD, whatever is requested). To compare them with a plan priced in the
 * traveler's currency we convert with the ECB reference rates published by
 * Frankfurter (free, no key). Converted figures are labelled as such in the
 * UI; when a rate is unavailable the price is simply not converted.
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

const TTL_MS = 12 * 60 * 60 * 1000;
const cache = new Map<string, { rate: number | null; at: number }>();

/** "$383 USD" -> "USD", "€120" -> "EUR"; Tripadvisor's default is USD. */
export function listedCurrency(display?: string): string {
  const code = /\b([A-Z]{3})\b/.exec(display ?? '')?.[1];

  if (code) return code;

  const symbol = Object.keys(SYMBOLS).find((s) => display?.includes(s));

  return symbol ? SYMBOLS[symbol] : 'USD';
}

/** How many `to` one `from` buys, or null when no rate is available. */
export async function exchangeRate(
  from: string,
  to: string,
): Promise<number | null> {
  if (from === to) return 1;

  const key = `${from}:${to}`;
  const cached = cache.get(key);

  if (cached && Date.now() - cached.at < TTL_MS) return cached.rate;

  let rate: number | null = null;

  try {
    const url = new URL('https://api.frankfurter.dev/v1/latest');
    url.searchParams.set('base', from);
    url.searchParams.set('symbols', to);

    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

    if (response.ok) {
      const body = (await response.json()) as {
        rates?: Record<string, number>;
      };
      const value = body.rates?.[to];

      rate = typeof value === 'number' && value > 0 ? value : null;
    }
  } catch {
    rate = null;
  }

  cache.set(key, { rate, at: Date.now() });

  return rate;
}
