/**
 * Turns the CORS_ORIGINS setting into the exact strings browsers send in the
 * `Origin` header: scheme + host + port, no path, no trailing slash. A value
 * like "http://localhost:3000/ " (slash and space) would otherwise never match
 * and silently block every cookie-authenticated request.
 */
export const DEFAULT_ORIGIN = 'http://localhost:3000';

export function parseAllowedOrigins(raw: string | undefined): string[] {
  const origins = (raw?.trim() ? raw : DEFAULT_ORIGIN)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      try {
        return new URL(origin).origin;
      } catch {
        return origin.replace(/\/+$/, '');
      }
    });

  return [...new Set(origins)];
}
