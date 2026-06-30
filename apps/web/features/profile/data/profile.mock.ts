import avatar from "@/assets/avatar.jpg";
import iceland from "@/assets/dest-iceland.jpg";
import japan from "@/assets/dest-kyoto.jpg";
import italy from "@/assets/dest-santorini.jpg";
import { ProfileResponse } from "../types";

export const profileMock: ProfileResponse = {
  hero: {
    name: "Paksh Gupta",

    username: "@paksh",

    avatar,

    passportNumber: "VYG-000001",

    memberSince: "2026",

    bio: "Collecting memories instead of destinations.",
  },

  stats: [
    {
      label: "Countries",

      value: "12",

      icon: "globe",
    },

    {
      label: "Trips",

      value: "18",

      icon: "plane",
    },

    {
      label: "Memories",

      value: "328",

      icon: "camera",
    },

    {
      label: "Distance",

      value: "46,000 km",

      icon: "route",
    },
  ],

  achievements: [
    {
      id: "1",

      title: "Sunrise Collector",

      description: "Watched 20 sunrises while traveling.",

      unlocked: true,

      icon: "sun",
    },

    {
      id: "2",

      title: "Cafe Explorer",

      description: "Visited 100 local cafés.",

      unlocked: true,

      icon: "coffee",
    },

    {
      id: "3",

      title: "Slow Traveler",

      description: "Stayed 7+ days on five trips.",

      unlocked: true,

      icon: "clock",
    },
  ],

  countries: [
    {
      id: "1",

      country: "Japan",

      image: japan,

      trips: 2,
    },

    {
      id: "2",

      country: "Italy",

      image: italy,

      trips: 3,
    },

    {
      id: "3",

      country: "Iceland",

      image: iceland,

      trips: 1,
    },
  ],

  timeline: [
    {
      id: "1",

      year: "2022",

      title: "Joined Voyager",

      description:
        "Started documenting every journey instead of only destinations.",
    },

    {
      id: "2",

      year: "2023",

      title: "100 Memories",

      description: "Your first hundred memories captured across six countries.",
    },

    {
      id: "3",

      year: "2025",

      title: "Travel DNA Unlocked",

      description: "Voyager understood your unique travel personality.",
    },
  ],

  services: [
    {
      id: "1",

      name: "Google",

      connected: true,

      logo: "🟢",
    },

    {
      id: "2",

      name: "Apple",

      connected: false,

      logo: "",
    },

    {
      id: "3",

      name: "Google Maps",

      connected: true,

      logo: "📍",
    },

    {
      id: "4",

      name: "Calendar",

      connected: true,

      logo: "📅",
    },
  ],

  preferences: [
    {
      title: "Travel Style",

      value: "Slow Travel",
    },

    {
      title: "Budget",

      value: "Comfort",
    },

    {
      title: "Preferred Climate",

      value: "Warm",
    },

    {
      title: "Favorite Companion",

      value: "Solo",
    },
  ],

  exports: [
    {
      title: "Memory Book",

      description: "Download every journal, memory and photograph.",
    },

    {
      title: "Travel DNA",

      description: "Export your evolving travel personality.",
    },
  ],

  ending: {
    title: "Your story is only beginning.",

    description:
      "Every future journey will teach Voyager something new about the way you experience the world.",
  },
};
