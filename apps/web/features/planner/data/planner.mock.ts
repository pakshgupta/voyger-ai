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

  journey: [
    {
      id: "1",

      period: "Morning",

      title: "Espresso beside the harbour",

      description: "Start your day slowly with fresh pastries and ocean air.",

      image: cafe,

      duration: "1 Hour",
    },

    {
      id: "2",

      period: "Late Morning",

      title: "Explore Positano",

      description: "Lose yourself in colourful streets and hidden staircases.",

      image: town,

      duration: "3 Hours",
    },

    {
      id: "3",

      period: "Afternoon",

      title: "Seafood Lunch",

      description: "A long lunch overlooking the Mediterranean.",

      image: beach,

      duration: "2 Hours",
    },

    {
      id: "4",

      period: "Golden Hour",

      title: "Private Boat Ride",

      description: "Watch the coastline glow before sunset.",

      image: coast,

      duration: "2 Hours",
    },
  ],

  experiences: [
    {
      id: "1",

      title: "Private Boat Tour",

      subtitle: "Most loved experience",

      image: coast,
    },

    {
      id: "2",

      title: "Cooking Class",

      subtitle: "Learn authentic pasta",

      image: cafe,
    },

    {
      id: "3",

      title: "Wine Tasting",

      subtitle: "Small local vineyard",

      image: town,
    },
  ],

  stay: {
    id: "hotel",

    name: "Hotel Santa Caterina",

    location: "Amalfi Coast",

    image: beach,

    rating: 4.9,

    nights: 7,

    description:
      "A quiet cliffside hotel where every room opens toward the Mediterranean.",
  },

  flight: {
    airline: "ITA Airways",

    flightNumber: "AZ204",

    from: "DEL",

    to: "NAP",

    departure: "09:45",

    arrival: "17:40",

    seat: "12A",

    gate: "B7",
  },

  food: [
    {
      id: "1",

      title: "Seafood by the Marina",

      subtitle: "Lunch",

      image: cafe,

      description: "Fresh catch, lemon pasta and slow afternoons.",
    },

    {
      id: "2",

      title: "Sunset Wine",

      subtitle: "Evening",

      image: town,

      description: "Watch the coastline disappear into golden light.",
    },
  ],

  packing: {
    weather: "Sunny",

    temperature: 23,

    items: [
      "Walking Shoes",
      "Linen Shirts",
      "Light Jacket",
      "Sunglasses",
      "Camera",
    ],
  },

  ending: {
    happinessScore: 96,

    title: "Everything is ready.",

    description:
      "Your journey has been designed around how you naturally travel.",

    cta: "Start This Journey",
  },
};
