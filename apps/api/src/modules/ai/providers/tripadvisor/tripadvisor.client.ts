import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  pickGeo,
  type TripadvisorAutocompleteItem,
  type TripadvisorGeo,
} from './tripadvisor.mappers';

export const DEFAULT_HOST = 'tripadvisor-com1.p.rapidapi.com';
const TIMEOUT_MS = 20_000;
const GEO_TTL_MS = 24 * 60 * 60 * 1000;
const GEO_CACHE_MAX = 500;

interface TripadvisorEnvelope {
  status?: boolean;
  message?: string;
  errors?: Record<string, string>;
}

/**
 * Thin client for the Tripadvisor RapidAPI product. Responses are large and
 * metered, so place lookups are cached in memory. The API key is only ever
 * sent as a header and never appears in errors or logs.
 */
@Injectable()
export class TripadvisorClient {
  private readonly geoCache = new Map<
    string,
    { geo: TripadvisorGeo; expires: number }
  >();

  constructor(private readonly config: ConfigService) {}

  async get<T>(
    path: string,
    params: Record<string, string | number>,
  ): Promise<T> {
    const key = this.config.get<string>('RAPID_API_TRAVEL_API_KEY');

    if (!key) {
      throw new ServiceUnavailableException(
        'Tripadvisor provider is not configured',
      );
    }

    const host =
      this.config.get<string>('RAPID_API_TRAVEL_HOST') ?? DEFAULT_HOST;
    const url = new URL(`https://${host}${path}`);

    for (const [name, value] of Object.entries(params)) {
      url.searchParams.set(name, String(value));
    }

    let response: Response;

    try {
      response = await fetch(url, {
        headers: { 'x-rapidapi-key': key, 'x-rapidapi-host': host },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Tripadvisor request failed or timed out',
      );
    }

    if (!response.ok) {
      // 403 = not subscribed, 429 = quota. Status only: never echo the body.
      throw new ServiceUnavailableException(
        `Tripadvisor returned HTTP ${response.status}`,
      );
    }

    const body = (await response.json()) as T & TripadvisorEnvelope;

    // The API reports bad parameters as HTTP 200 with `status: false`.
    if (body.status === false) {
      const detail = Object.values(body.errors ?? {}).join('; ');

      throw new BadRequestException(
        `Tripadvisor rejected the request${detail ? `: ${detail}` : ''}`,
      );
    }

    return body;
  }

  /** Resolves "Lisbon" to Tripadvisor's geo id (cached for a day). */
  async resolveGeo(place: string): Promise<TripadvisorGeo> {
    const cacheKey = place.trim().toLowerCase();
    const cached = this.geoCache.get(cacheKey);

    if (cached && cached.expires > Date.now()) return cached.geo;

    const result = await this.get<{ data?: TripadvisorAutocompleteItem[] }>(
      '/auto-complete',
      { query: place.trim() },
    );
    const geo = pickGeo(result.data);

    if (!geo) {
      throw new BadRequestException(
        `Tripadvisor could not find a destination called "${place}"`,
      );
    }

    if (this.geoCache.size >= GEO_CACHE_MAX) {
      this.geoCache.delete(this.geoCache.keys().next().value as string);
    }
    this.geoCache.set(cacheKey, { geo, expires: Date.now() + GEO_TTL_MS });

    return geo;
  }
}
