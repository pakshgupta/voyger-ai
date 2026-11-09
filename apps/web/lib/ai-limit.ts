/**
 * The API refuses AI work with a code once an account's free AI requests are
 * used up (402), or when Voyager's AI budget for the day is spent (503).
 */
export const AI_QUOTA_EXHAUSTED = "AI_QUOTA_EXHAUSTED";
export const AI_DAILY_LIMIT_REACHED = "AI_DAILY_LIMIT_REACHED";

function codeOf(error: unknown): string | undefined {
  const data = (error as { response?: { data?: { error?: unknown } } })
    ?.response?.data?.error;
  return typeof data === "object" && data !== null
    ? (data as { code?: string }).code
    : undefined;
}

export function isAiLimit(error: unknown): boolean {
  const code = codeOf(error);
  return code === AI_QUOTA_EXHAUSTED || code === AI_DAILY_LIMIT_REACHED;
}

/** What to tell the traveler, or null when the error isn't about the limit. */
export function aiLimitMessage(error: unknown): string | null {
  switch (codeOf(error)) {
    case AI_QUOTA_EXHAUSTED:
      return "You've used all your free AI requests. Paid plans are coming soon; everything you've already planned stays yours.";
    case AI_DAILY_LIMIT_REACHED:
      return "Voyager's AI has reached its limit for today. Please try again tomorrow.";
    default:
      return null;
  }
}
