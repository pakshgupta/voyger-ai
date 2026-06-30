import friends from "@/assets/memory-friends.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";
import paris from "@/assets/memory-paris.jpg";

import type { MemoryBook } from "../types";

export const memoryBookMock: MemoryBook = {
  id: "paris",

  title: "Paris Escape",

  city: "Paris",

  country: "France",

  coverImage: paris,

  startDate: "12 March 2026",

  endDate: "18 March 2026",

  mood: "Comfort",

  memoryCount: 24,

  placeCount: 12,

  restaurantCount: 8,

  distance: "28 km",

  aiReflection:
    "Paris slowed you down. You spent less time rushing between attractions and more time enjoying cafés, conversations and quiet streets. This journey had one of your highest happiness scores.",

  timeline: [
    {
      id: "1",

      time: "09:00",

      title: "Breakfast at Café de Flore",

      description: "The croissant everyone still talks about.",

      image: paris,
    },
    {
      id: "2",

      time: "12:30",

      title: "Louvre Museum",

      description: "Spent nearly four hours exploring art and history.",

      image: paris,
    },
    {
      id: "3",

      time: "18:45",

      title: "Sunset at Eiffel Tower",

      description: "Golden hour with perfect weather.",

      image: paris,
    },
  ],

  gallery: [
    {
      id: "1",

      image: paris,

      caption: "Morning coffee in Saint-Germain.",
    },
    {
      id: "2",

      image: lisbon,

      caption: "Walking around hidden streets.",
    },
    {
      id: "3",

      image: friends,

      caption: "Best evening of the trip.",
    },
    {
      id: "4",

      image: paris,

      caption: "The perfect sunset.",
    },
    {
      id: "5",

      image: lisbon,

      caption: "A quiet café moment.",
    },
    {
      id: "6",

      image: friends,

      caption: "Late night conversations.",
    },
  ],

  places: [
    {
      id: "1",

      name: "Eiffel Tower",

      category: "Landmark",

      image: paris,

      description: "Visited during golden hour.",
    },
    {
      id: "2",

      name: "Louvre",

      category: "Museum",

      image: paris,

      description: "Half a day exploring the galleries.",
    },
    {
      id: "3",

      name: "Montmartre",

      category: "Neighborhood",

      image: paris,

      description: "Slow evening walk with cafés.",
    },
  ],

  restaurants: [
    {
      id: "1",

      name: "Café de Flore",

      cuisine: "French",

      image: paris,

      rating: 4.9,
    },
    {
      id: "2",

      name: "Le Relais",

      cuisine: "French",

      image: paris,

      rating: 4.8,
    },
  ],

  journal: [
    {
      id: "1",

      date: "13 March",

      title: "The Slow Morning",

      content:
        "Today reminded me that not every trip needs a checklist. Sitting in a café watching the city wake up felt more memorable than visiting another attraction.",
    },
    {
      id: "2",

      date: "17 March",

      title: "Last Evening",

      content:
        "We walked for hours without a destination. Somehow those walks became my favorite memories.",
    },
  ],

  people: [
    {
      id: "1",

      name: "Sarah",

      avatar: friends,

      relationship: "Friend",
    },
    {
      id: "2",

      name: "Alex",

      avatar: friends,

      relationship: "Friend",
    },
  ],

  route: [
    {
      id: "1",

      title: "Hotel Regina",

      subtitle: "Check In",

      image: paris,

      latitude: 48.865,

      longitude: 2.328,
    },

    {
      id: "2",

      title: "Louvre",

      subtitle: "Museum",

      image: paris,

      latitude: 48.861,

      longitude: 2.336,
    },

    {
      id: "3",

      title: "Cafe de Flore",

      subtitle: "Lunch",

      image: paris,

      latitude: 48.855,

      longitude: 2.333,
    },

    {
      id: "4",

      title: "Eiffel Tower",

      subtitle: "Sunset",

      image: paris,

      latitude: 48.858,

      longitude: 2.294,
    },
  ],
};
