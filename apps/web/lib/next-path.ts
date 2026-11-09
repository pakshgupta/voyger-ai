/**
 * A `?next=` value that is safe to send people to after signing in: a path
 * on this site, never another site ("//evil.com", "https://…", "/\evil").
 */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.includes("\\") || [...raw].some((c) => c.charCodeAt(0) < 32)) {
    return null;
  }
  return raw;
}

/** The sign-in page, coming back to where the visitor is now. */
export function loginPath(): string {
  if (typeof window === "undefined") return "/login";
  const here = window.location.pathname + window.location.search;
  return here === "/" || here.startsWith("/login")
    ? "/login"
    : `/login?next=${encodeURIComponent(here)}`;
}
