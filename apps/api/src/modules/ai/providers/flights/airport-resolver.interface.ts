export interface AirportResolver {
  /**
   * "Delhi", "Delhi (DEL)" or "DEL" -> "DEL". Returns null when nothing
   * matches or the lookup is unavailable (never throws).
   */
  resolveIataCode(text: string): Promise<string | null>;
}

/** An explicit code in the text wins: "DEL" or "Delhi (DEL)". */
export function explicitIataCode(text: string): string | null {
  const trimmed = text.trim();

  if (/^[A-Za-z]{3}$/.test(trimmed)) return trimmed.toUpperCase();

  return /\(([A-Z]{3})\)/.exec(trimmed)?.[1] ?? null;
}
