import { Recommendation } from "@/types";

import { createCrudService, request } from "../api";

import { recommendationEndpoints } from "./endpoints";

const crud = createCrudService<Recommendation>({
  root: recommendationEndpoints.root,

  details: (id) => `${recommendationEndpoints.root}/${id}`,
});

export const recommendationService = {
  ...crud,

  getTopRecommendations() {
    return request.get<Recommendation[]>(recommendationEndpoints.top);
  },

  refreshRecommendations() {
    return request.post<Recommendation[]>(recommendationEndpoints.refresh);
  },
};
