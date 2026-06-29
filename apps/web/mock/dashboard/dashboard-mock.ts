import { DashboardData } from "@/features/home/types";

export const dashboardMock: DashboardData = {
  user: {
    firstName: "Paksh",
    greeting: "Good Morning",
  },

  currentJourney: {
    id: "trip_001",

    title: "Lisbon, Sintra & Atlantic Coast",

    coverImage: "https://images.unsplash.com/photo-1513735492246-483525079686",

    status: "upcoming",

    destination: {
      city: "Lisbon",
      country: "Portugal",
      countryCode: "PT",

      coordinates: {
        latitude: 38.7223,
        longitude: -9.1393,
      },
    },

    startDate: "2026-08-12",

    endDate: "2026-08-21",

    duration: 10,

    travelers: 2,

    travelStyle: ["Food", "Slow Travel", "Photography"],

    countdownDays: 12,

    weather: {
      temperature: 24,
      condition: "Sunny",
      icon: "sun",
    },

    planning: {
      completion: 92,

      completedAgents: [
        "Planner",
        "Flights",
        "Hotels",
        "Restaurants",
        "Budget",
        "Weather",
      ],

      pendingAgents: ["Packing", "Local Events"],
    },

    budget: {
      currency: "EUR",
      total: 2600,
      planned: 2215,
      spent: 0,
    },

    itinerary: {
      totalDays: 10,
      destinations: 14,
      bookingsCompleted: 6,
    },
  },

  aiInsight: {
    summary:
      "Everything is almost ready. Weather looks pleasant, your stays are confirmed, and Voyager found three authentic local experiences you'll probably love.",

    recommendationCount: 3,

    alertCount: 0,

    confidence: 96,
  },

  stats: [
    {
      id: "countries",

      label: "Countries Visited",

      value: "12",

      icon: "globe",

      helper: "+2 this year",
    },

    {
      id: "memories",

      label: "Travel Memories",

      value: "184",

      icon: "camera",

      helper: "Growing collection",
    },

    {
      id: "distance",

      label: "Distance Explored",

      value: "38,420 km",

      icon: "route",

      helper: "Across 3 continents",
    },

    {
      id: "days",

      label: "Days Traveled",

      value: "94",

      icon: "calendar",

      helper: "Lifetime adventures",
    },
  ],

  quickActions: [
    {
      id: "plan",

      title: "Plan a Journey",

      description: "Describe your dream destination and let Voyager build it.",

      href: "/plan",

      icon: "sparkles",
    },

    {
      id: "memories",

      title: "Open Memory Book",

      description: "Relive your favorite moments and AI reflections.",

      href: "/memories",

      icon: "book-open",
    },

    {
      id: "recommendations",

      title: "Explore Destinations",

      description:
        "Discover places perfectly matched to your travel personality.",

      href: "/recommendations",

      icon: "compass",
    },
  ],

  inspirations: [
    {
      id: "japan",

      city: "Kyoto",

      country: "Japan",

      image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e",

      match: 98,

      reason: "Perfect for your love of culture, food, and slow travel.",

      bestSeason: "Spring",

      estimatedBudget: "₹1.8L",
    },

    {
      id: "norway",

      city: "Lofoten",

      country: "Norway",

      image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",

      match: 94,

      reason: "Amazing landscapes with peaceful photography spots.",

      bestSeason: "September",

      estimatedBudget: "₹2.4L",
    },

    {
      id: "new-zealand",

      city: "Queenstown",

      country: "New Zealand",

      image: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800",

      match: 91,

      reason: "Adventure mixed with breathtaking nature.",

      bestSeason: "November",

      estimatedBudget: "₹2.7L",
    },
  ],

  recentMemories: [
    {
      id: "memory_1",

      tripTitle: "Swiss Escape",

      location: "Interlaken",

      image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb",

      date: "May 2026",

      likes: 42,

      highlight: "Sunrise above the Alps with fresh mountain air.",

      aiReflection:
        "You always slow down around mountains. Nature seems to be your favorite reset button.",
    },

    {
      id: "memory_2",

      tripTitle: "Italian Summer",

      location: "Amalfi Coast",

      image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",

      date: "August 2025",

      likes: 67,

      highlight: "A hidden seaside café with homemade lemon desserts.",

      aiReflection:
        "Your happiest memories often revolve around local food and quiet streets.",
    },
  ],
};
