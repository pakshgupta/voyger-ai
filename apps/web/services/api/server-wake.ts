import type { InternalAxiosRequestConfig } from "axios";

/**
 * The API runs on a free host that sleeps after ~15 idle minutes, and the
 * first request after that waits while it boots (up to about a minute).
 * This tracks requests so the UI can say so instead of looking frozen.
 *
 * "Waking" is shown only when a request is slow AND the server hasn't
 * answered recently: a slow AI call on a warm server is not a cold start.
 */

/** How long a request may take before we explain the wait. */
const SLOW_AFTER_MS = 3_500;
/** After this long without a response, assume the server may be asleep. */
const IDLE_AFTER_MS = 10 * 60_000;
/** A cold start can outlast the default 30s timeout. */
const COLD_TIMEOUT_MS = 90_000;

type WakeConfig = InternalAxiosRequestConfig & {
  /** Background request: warms the server but never shows the notice. */
  _silent?: boolean;
  _wakeTimer?: ReturnType<typeof setTimeout>;
  _wakeSlow?: boolean;
};

let lastResponseAt = 0;
let slowCount = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function mayBeAsleep() {
  return Date.now() - lastResponseAt > IDLE_AFTER_MS;
}

export const serverWake = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  isWaking: () => slowCount > 0,
  mayBeAsleep,
};

export function onRequest(config: InternalAxiosRequestConfig) {
  const c = config as WakeConfig;
  if (typeof window === "undefined" || !mayBeAsleep()) return config;

  if (c.timeout === undefined || c.timeout < COLD_TIMEOUT_MS) {
    c.timeout = COLD_TIMEOUT_MS;
  }

  if (!c._silent) {
    c._wakeTimer = setTimeout(() => {
      if (!mayBeAsleep()) return; // another request already woke it
      c._wakeSlow = true;
      slowCount += 1;
      emit();
    }, SLOW_AFTER_MS);
  }

  return config;
}

/** Call once per request when it settles (success or failure). */
export function onSettled(config: InternalAxiosRequestConfig | undefined, answered: boolean) {
  if (answered) lastResponseAt = Date.now();

  const c = config as WakeConfig | undefined;
  if (c?._wakeTimer) clearTimeout(c._wakeTimer);
  if (c?._wakeSlow) {
    c._wakeSlow = false;
    slowCount = Math.max(0, slowCount - 1);
  }

  // Once the server answers, every waiting request is about to finish too.
  if (answered && slowCount > 0) slowCount = 0;
  emit();
}
