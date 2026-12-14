import { AxiosError, InternalAxiosRequestConfig } from "axios";

import { authEndpoints } from "../auth/endpoints";

import { apiClient } from "./client";
import { onRequest, onSettled } from "./server-wake";

// Cold-start tracking (see server-wake.ts). Registered first so it sees
// every response, including ones the refresh handler below retries.
apiClient.interceptors.request.use(onRequest);
apiClient.interceptors.response.use(
  (response) => {
    onSettled(response.config, true);
    return response;
  },
  (error: AxiosError) => {
    // A 502-504 is the proxy giving up on a server that is still booting.
    const status = error.response?.status ?? 0;
    onSettled(error.config, status > 0 && (status < 502 || status > 504));
    return Promise.reject(error);
  },
);

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

/**
 * Auth endpoints that must never trigger a refresh attempt: a 401 from
 * login/refresh/logout is a real answer, not an expired session.
 */
const NO_REFRESH = [
  authEndpoints.login,
  authEndpoints.signup,
  authEndpoints.refresh,
  authEndpoints.logout,
];

/**
 * Refresh tokens rotate on every use, and all tabs share one cookie jar, so
 * only one refresh may run at a time across the whole browser:
 * - within a tab, concurrent 401s share one promise (single-flight);
 * - across tabs, a Web Lock queues them, and a tab that gets the lock just
 *   after another tab refreshed skips its own call, since the cookies are
 *   already new;
 * - if two refreshes still race (no Web Locks, another browser window), the
 *   API answers the loser with 409 instead of revoking: wait, then retry the
 *   original request with the winner's cookies.
 */
const REFRESH_LOCK = "voyager-auth-refresh";
const REFRESHED_AT_KEY = "voyager:auth-refreshed-at";
const JUST_REFRESHED_MS = 5_000;
const RACE_RETRY_DELAY_MS = 800;

let refreshing: Promise<void> | null = null;

function refreshedRecently() {
  try {
    const at = Number(localStorage.getItem(REFRESHED_AT_KEY));
    return Number.isFinite(at) && Date.now() - at < JUST_REFRESHED_MS;
  } catch {
    return false;
  }
}

function markRefreshed() {
  try {
    localStorage.setItem(REFRESHED_AT_KEY, String(Date.now()));
  } catch {
    // Storage blocked: the 409 path still covers the race.
  }
}

async function refreshOnce() {
  if (refreshedRecently()) return;

  try {
    await apiClient.post(authEndpoints.refresh);
    markRefreshed();
  } catch (error) {
    if ((error as AxiosError).response?.status === 409) {
      await new Promise((resolve) => setTimeout(resolve, RACE_RETRY_DELAY_MS));
      return;
    }
    throw error;
  }
}

async function withRefreshLock(task: () => Promise<void>): Promise<void> {
  const locks =
    typeof navigator !== "undefined" && "locks" in navigator
      ? navigator.locks
      : undefined;

  if (!locks) return task();
  await locks.request(REFRESH_LOCK, task);
}

function refreshSession() {
  refreshing ??= withRefreshLock(refreshOnce).finally(() => {
    refreshing = null;
  });

  return refreshing;
}

apiClient.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;

    const shouldRefresh =
      error.response?.status === 401 &&
      original &&
      !original._retried &&
      !NO_REFRESH.some((path) => original.url?.startsWith(path));

    if (!shouldRefresh) {
      return Promise.reject(error);
    }

    original._retried = true;

    try {
      await refreshSession();
    } catch {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("voyager:session-expired"));
      }

      return Promise.reject(error);
    }

    return apiClient(original);
  },
);
