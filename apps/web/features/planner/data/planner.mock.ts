import amalfi from "@/assets/dest-santorini.jpg";
import { PlannerResponse } from "../types";

export const plannerMock: PlannerResponse = {
  hero: {
    title: "Design your next journey.",

    subtitle:
      "Not another itinerary. A journey shaped around how you love to travel.",

    searchPlaceholder: "Where are you dreaming of going?",
  },

  destination: {
    id: "amalfi",

    title: "Amalfi Coast",

    country: "Italy",

    coverImage: amalfi,

    tagline:
      "Where mornings begin with espresso and evenings end beside the sea.",

    description:
      "Colorful villages, winding coastal roads and slow Mediterranean afternoons designed for travelers who enjoy beautiful moments more than busy schedules.",

    bestMonths: ["April", "May", "September"],

    duration: "8 Days",

    estimatedBudget: {
      currency: "₹",

      amount: 180000,

      formatted: "₹1.8L",
    },
  },

  ai: {
    title: "Voyager already has an idea...",

    message:
      "Based on your previous journeys, you seem happiest near the ocean, in walkable cities, with relaxed mornings and local cafés. Amalfi feels like your next chapter.",
  },
};
