import { AxiosError, InternalAxiosRequestConfig } from "axios";

import { apiClient } from "./client";

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    /**
     * JWT
     * Request Id
     * Locale
     * etc.
     */

    return config;
  },

  (error: AxiosError) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    /**
     * Refresh Token
     */

    return Promise.reject(error);
  },
);
