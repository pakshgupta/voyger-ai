/**
 * Google returns photos as resource names that need the API key to fetch. With
 * `skipHttpRedirect` the media endpoint instead answers with a short-lived,
 * key-free `photoUri` that browsers can load directly, so the key never leaves
 * the server.
 */
export async function resolveGooglePhoto(
  photoName: string | undefined,
  apiKey: string,
): Promise<string | undefined> {
  if (!photoName || !/^places\/[^/]+\/photos\/[^/]+$/.test(photoName)) {
    return undefined;
  }

  const url = new URL(`https://places.googleapis.com/v1/${photoName}/media`);
  url.searchParams.set('maxWidthPx', '720');
  url.searchParams.set('skipHttpRedirect', 'true');

  try {
    const response = await fetch(url, {
      headers: { 'X-Goog-Api-Key': apiKey },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return undefined;

    const body = (await response.json()) as { photoUri?: string };

    return body.photoUri?.startsWith('https://') ? body.photoUri : undefined;
  } catch {
    return undefined;
  }
}

/** Resolves the first photo of each place, in parallel, never throwing. */
export function resolveFirstPhotos(
  places: { photos?: { name?: string }[] }[],
  apiKey: string,
): Promise<(string | undefined)[]> {
  return Promise.all(
    places.map((place) => resolveGooglePhoto(place.photos?.[0]?.name, apiKey)),
  );
}
