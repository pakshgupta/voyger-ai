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

// Single-flight: concurrent 401s share one refresh request.
let refreshing: Promise<void> | null = null;

function refreshSession() {
  refreshing ??= apiClient
    .post(authEndpoints.refresh)
    .then(() => undefined)
    .finally(() => {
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
