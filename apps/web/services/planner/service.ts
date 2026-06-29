import { Journey, PlannerProgress, PlannerState } from "@/types";

import { request } from "../api";

import { plannerEndpoints } from "./endpoints";

export const plannerService = {
  generate(body: PlannerState) {
    return request.post<Journey, PlannerState>(plannerEndpoints.generate, body);
  },

  getProgress() {
    return request.get<PlannerProgress>(plannerEndpoints.progress);
  },

  optimize(body: PlannerState) {
    return request.post<Journey, PlannerState>(plannerEndpoints.optimize, body);
  },
};
