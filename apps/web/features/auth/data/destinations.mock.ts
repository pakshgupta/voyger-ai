import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import morocco from "@/assets/dest-morocco.jpg";
import santorini from "@/assets/dest-santorini.jpg";

import type { DestinationOption } from "../types";

export const destinationsMock: DestinationOption[] = [
  {
    id: "japan",
    name: "Japan",
    image: kyoto,
  },
  {
    id: "iceland",
    name: "Iceland",
    image: iceland,
  },
  {
    id: "greece",
    name: "Santorini",
    image: santorini,
  },
  {
    id: "morocco",
    name: "Morocco",
    image: morocco,
  },
];
