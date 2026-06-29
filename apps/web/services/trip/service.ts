import { Journey, UUID } from "@/types";

import { createCrudService, request } from "../api";

import { tripEndpoints } from "./endpoints";

const crud = createCrudService<Journey>({
  root: tripEndpoints.root,

  details: tripEndpoints.details,
});

export const tripService = {
  ...crud,

  getCurrentTrip() {
    return request.get<Journey>(tripEndpoints.current);
  },

  getTodayTrip() {
    return request.get<Journey>(tripEndpoints.today);
  },

  startJourney(id: UUID) {
    return request.post<Journey>(tripEndpoints.start(id));
  },

  finishJourney(id: UUID) {
    return request.post<Journey>(tripEndpoints.finish(id));
  },
};
