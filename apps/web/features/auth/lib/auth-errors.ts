import { isAxiosError } from "axios";

export type AuthMode = "login" | "signup";

const SERVER_TROUBLE =
  "Something went wrong on our side. Please try again in a moment.";

/**
 * Turns a failed auth request into one calm, specific sentence. The API's
 * raw messages are never shown as-is, and login failures never reveal whether
 * the email exists.
 */
export function getAuthErrorMessage(error: unknown, mode: AuthMode): string {
  if (!isAxiosError(error)) return SERVER_TROUBLE;

  if (!error.response) {
    return "We couldn't reach Voyager. Check your connection and try again.";
  }

  const { status, data } = error.response as {
    status: number;
    data?: { error?: { message?: unknown } };
  };

  switch (status) {
    case 401:
      return "That email and password don't match. Please try again.";
    case 429:
      return "Too many attempts. Please wait a minute and try again.";
    case 400: {
      const message = data?.error?.message;

      if (mode === "signup" && typeof message === "string") {
        if (/already exists/i.test(message)) {
          return "An account with this email already exists. Try signing in instead.";
        }
      }

      return "Please check your details and try again.";
    }
    default:
      return status >= 500
        ? SERVER_TROUBLE
        : "We couldn't complete that. Please try again.";
  }
}
