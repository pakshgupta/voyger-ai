/**
 * Reads an optional env var, treating empty strings and template placeholders
 * (YOUR_MODEL, <your-key>, changeme...) as "not set". A placeholder copied from
 * an example file would otherwise be used as a real value and fail later with
 * a confusing provider error.
 */
const PLACEHOLDER = /^(your[_-]|<.*>$|change[_-]?me|xxx+$|todo$)/i;

export function isPlaceholder(value: string | undefined): boolean {
  const trimmed = value?.trim();

  return !trimmed || PLACEHOLDER.test(trimmed);
}

export function envValue(name: string): string | undefined {
  const value = process.env[name];

  return isPlaceholder(value) ? undefined : value?.trim();
}

/** Keys shorter than this cannot be real provider keys (they are placeholders). */
const MIN_KEY_LENGTH = 20;

/** Names the AI provider keys that are missing, placeholders, or too short. */
export function suspectKeys(names: string[]): string[] {
  return names.filter((name) => {
    const value = process.env[name];

    return (
      isPlaceholder(value) || (value as string).trim().length < MIN_KEY_LENGTH
    );
  });
}
