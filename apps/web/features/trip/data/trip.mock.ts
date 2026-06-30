import paris from "@/assets/memory-paris.jpg";

import type { TripResponse } from "../types";

export const tripMock: TripResponse = {
  title: "Paris Escape",

  city: "Paris",

  country: "France",

  coverImage: paris,

  currentDay: 3,

  totalDays: 7,

  weather: {
    temperature: 22,

    condition: "Sunny",

    icon: "sun",

    humidity: 42,

    wind: 12,
  },

  budget: {
    total: 180000,

    spent: 76000,

    remaining: 104000,

    currency: "₹",
  },

  timeline: [],

  reservations: [],

  ai: {
    title: "Good Morning 👋",

    message:
      "Today is perfect for exploring Montmartre before the crowds arrive. Sunset near the Eiffel Tower should be spectacular around 7:18 PM.",
  },

  tips: [],

  emergency: {
    police: "17",

    ambulance: "15",

    embassy: "+33 1 40 50 70 70",
  },

  reflection: {
    title: "",

    description: "",
  },

  actions: [
    {
      id: "maps",

      title: "Open Map",

      icon: "map",
    },
    {
      id: "chat",

      title: "Ask AI",

      icon: "sparkles",
    },
    {
      id: "camera",

      title: "Capture",

      icon: "camera",
    },
  ],
};
