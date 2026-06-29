import axios from "axios";

import { env } from "@/config/env";

export const apiClient = axios.create({
  baseURL: env.apiUrl,

  timeout: 30000,

  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});
