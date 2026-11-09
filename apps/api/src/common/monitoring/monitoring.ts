import * as Sentry from '@sentry/node';

/**
 * Error monitoring (Sentry). Off unless SENTRY_DSN is set, so local
 * development and tests send nothing. Only server faults are reported, never
 * request bodies, cookies, AI prompts or user details.
 */
let enabled = false;

export function initMonitoring(): boolean {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn || enabled) return enabled;

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    release: process.env.RENDER_GIT_COMMIT ?? process.env.SENTRY_RELEASE,
    // Errors only; no performance tracing (it costs quota on the free plan).
    tracesSampleRate: 0,
    // Collect the error and where it happened, nothing about the traveler:
    // no cookies, headers, bodies, query strings, AI prompts or replies,
    // database queries or local variables (they can hold trip details).
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    beforeSend(event) {
      // Belt and braces: never ship cookies or auth headers.
      if (event.request) {
        delete event.request.cookies;
        delete event.request.data;
        if (event.request.headers) {
          delete event.request.headers.cookie;
          delete event.request.headers.authorization;
        }
      }
      return event;
    },
  });
  enabled = true;

  return enabled;
}

/** Reports an unexpected error, with a little context. No-op when off. */
export function reportError(
  error: unknown,
  context: Record<string, string | number | undefined> = {},
): void {
  if (!enabled) return;

  Sentry.withScope((scope) => {
    for (const [key, value] of Object.entries(context)) {
      if (value !== undefined) scope.setTag(key, String(value));
    }
    Sentry.captureException(error);
  });
}

/** Sends anything queued before the process exits. */
export async function flushMonitoring(): Promise<void> {
  if (enabled) await Sentry.flush(2000);
}
