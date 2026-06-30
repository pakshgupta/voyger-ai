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

  timeline: [
    {
      id: "1",

      time: "08:30",

      title: "Breakfast at Café de Flore",

      description: "Fresh croissants and coffee before exploring Paris.",

      image: paris,

      completed: true,

      current: false,

      category: "food",

      latitude: 48.855,

      longitude: 2.333,
    },

    {
      id: "2",

      time: "10:30",

      title: "Explore Louvre Museum",

      description: "Reserved ticket. Estimated duration 3 hours.",

      image: paris,

      completed: false,

      current: true,

      category: "activity",

      latitude: 48.861,

      longitude: 2.336,
    },

    {
      id: "3",

      time: "16:00",

      title: "Walk through Montmartre",

      description: "Photography and cafés.",

      image: paris,

      completed: false,

      current: false,

      category: "activity",

      latitude: 48.886,

      longitude: 2.343,
    },

    {
      id: "4",

      time: "19:00",

      title: "Sunset at Eiffel Tower",

      description: "Golden hour photos.",

      image: paris,

      completed: false,

      current: false,

      category: "activity",

      latitude: 48.858,

      longitude: 2.294,
    },
  ],

  reservations: [
    {
      id: "hotel",

      type: "hotel",

      title: "Hotel Regina Louvre",

      subtitle: "Check-in",

      image: paris,

      time: "3:00 PM",

      date: "18 March",

      address: "2 Place des Pyramides, Paris",

      confirmationCode: "HTL-92873",

      status: "upcoming",

      latitude: 48.865,

      longitude: 2.331,
    },

    {
      id: "restaurant",

      type: "restaurant",

      title: "Le Jules Verne",

      subtitle: "Dinner Reservation",

      image: paris,

      time: "7:30 PM",

      date: "18 March",

      address: "Eiffel Tower",

      confirmationCode: "RST-83911",

      status: "upcoming",

      latitude: 48.858,

      longitude: 2.294,
    },
  ],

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
