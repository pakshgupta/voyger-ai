import { Booking, UUID } from "@/types";

import { createCrudService, request } from "../api";

import { bookingEndpoints } from "./endpoints";

const crud = createCrudService<Booking>({
  root: bookingEndpoints.root,

  details: bookingEndpoints.details,
});

export const bookingService = {
  ...crud,

  upcoming() {
    return request.get<Booking[]>(bookingEndpoints.upcoming);
  },

  cancel(id: UUID) {
    return request.post<void>(bookingEndpoints.cancel(id));
  },
};
