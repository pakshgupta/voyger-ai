import { aiLimitMessage } from "./ai-limit";

/** A calm, specific message for a failed request. Never shows raw API text. */
export function requestErrorMessage(error: unknown): string {
  const limit = aiLimitMessage(error);
  if (limit) return limit;

  const status = (error as { response?: { status?: number } })?.response?.status;
  const code = (error as { code?: string })?.code;

  if (code === "ECONNABORTED") {
    return "That took longer than expected. Please try again in a moment.";
  }

  if (status === undefined) {
    return "We couldn't reach Voyager. Check your connection and try again.";
  }

  switch (status) {
    case 404:
      return "We couldn't find that. It may have been removed.";
    case 503:
      return "Voyager's AI service isn't available right now. Please try again in a few minutes.";
    case 429:
      return "You've reached the limit for now. Please wait a minute and try again.";
    case 400:
      return "Some of those details didn't look right. Please check them and try again.";
    default:
      return "Something went wrong on our side. Please try again.";
  }
}
