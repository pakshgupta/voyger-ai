import coast from "@/assets/dest-iceland.jpg";
import {
  default as amalfi,
  default as beach,
} from "@/assets/dest-santorini.jpg";
import cafe from "@/assets/memory-lisbon.jpg";
import town from "@/assets/memory-paris.jpg";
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

  inspiration: [
    {
      id: "1",
      image: beach,
      title: "Sunrise by the sea",
    },
    {
      id: "2",
      image: cafe,
      title: "Slow café mornings",
    },
    {
      id: "3",
      image: town,
      title: "Hidden streets",
    },
    {
      id: "4",
      image: coast,
      title: "Ocean viewpoints",
    },
  ],

  travelDNA: [
    {
      title: "Coastal destinations",
      description: "Most of your happiest memories happened near the ocean.",
      percentage: 96,
    },
    {
      title: "Slow travel",
      description:
        "You usually spend more time exploring neighborhoods than landmarks.",
      percentage: 93,
    },
    {
      title: "Photography",
      description:
        "Golden hour and quiet mornings appear in almost every journey.",
      percentage: 90,
    },
  ],

  budget: {
    title: "This journey fits beautifully.",

    amount: "₹1.8L",

    description:
      "Enough for boutique hotels, unforgettable meals and spontaneous moments without feeling rushed.",

    highlights: [
      "Boutique Hotel",
      "Private Boat Tour",
      "Fine Dining",
      "Vespa Rental",
    ],
  },
};
