/**
 * Free photos for notable places: OpenStreetMap links many of them to
 * Wikidata, whose "image" (P18) is a Wikimedia Commons file. One batched
 * Wikidata call covers a whole search.
 */

const WIKIDATA = 'https://www.wikidata.org/w/api.php';
// Wikimedia asks API clients to identify themselves.
const USER_AGENT = 'Voyager/1.0 (travel planner; https://voyger-ai.vercel.app)';
const TIMEOUT_MS = 6000;
const BATCH = 50;

const cache = new Map<string, string | null>();

/** A sized Commons image URL for a file name (no API call). */
export function commonsImageUrl(fileName: string, width = 720): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
    fileName.replace(/ /g, '_'),
  )}?width=${width}`;
}

/** Photo URLs for Wikidata ids ("Q123"), keyed by id; missing when none. */
export async function wikidataPhotos(
  ids: (string | undefined)[],
): Promise<Map<string, string>> {
  const wanted = [
    ...new Set(ids.filter((id): id is string => !!id && /^Q\d+$/.test(id))),
  ];
  const result = new Map<string, string>();
  const todo = wanted.filter((id) => !cache.has(id));

  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const url = new URL(WIKIDATA);
    url.searchParams.set('action', 'wbgetentities');
    url.searchParams.set('ids', batch.join('|'));
    url.searchParams.set('props', 'claims');
    url.searchParams.set('format', 'json');

    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const body = (await response.json()) as {
        entities?: Record<
          string,
          { claims?: { P18?: { mainsnak?: { datavalue?: { value?: string } } }[] } }
        >;
      };

      for (const id of batch) {
        const file = body.entities?.[id]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
        cache.set(id, typeof file === 'string' ? commonsImageUrl(file) : null);
      }
    } catch {
      // No photos this time; try again next search.
    }
  }

  for (const id of wanted) {
    const url = cache.get(id);
    if (url) result.set(id, url);
  }

  return result;
}

/**
 * The lead photo of a Wikipedia article ("Kanazawa"), for destinations.
 * Free; null when there's no article or no photo.
 */
export async function wikipediaPhoto(title: string): Promise<string | null> {
  const key = `wp:${title.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key) ?? null;

  let photo: string | null = null;

  try {
    const response = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );

    if (response.ok) {
      const body = (await response.json()) as {
        thumbnail?: { source?: string };
        originalimage?: { source?: string };
      };
      // The summary thumbnail is 320px; Wikimedia serves any width from the
      // same path, so ask for one that suits a card.
      photo =
        body.thumbnail?.source?.replace(/\/\d+px-/, '/800px-') ??
        body.originalimage?.source ??
        null;
    }
  } catch {
    photo = null;
  }

  cache.set(key, photo);
  return photo;
}
