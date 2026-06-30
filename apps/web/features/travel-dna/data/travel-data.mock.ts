import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import beach from "@/assets/dest-santorini.jpg";
import { TravelDNAResponse } from "../types";

export const travelDNAMock: TravelDNAResponse = {
  hero: {
    title: "Your Travel DNA",

    subtitle: "A living profile that evolves with every journey you take.",

    image: beach,
  },

  traits: [
    {
      id: "1",

      title: "Slow Traveler",

      percentage: 94,

      description:
        "You enjoy exploring neighborhoods more than checking attractions.",

      color: "#D97A54",
    },

    {
      id: "2",

      title: "Ocean Lover",

      percentage: 91,

      description: "Most of your happiest memories happen near water.",

      color: "#6C8FA8",
    },

    {
      id: "3",

      title: "Food Explorer",

      percentage: 88,

      description: "Local cafés and authentic restaurants shape your trips.",

      color: "#4D6A57",
    },
  ],

  style: [
    {
      title: "Adventure",

      score: 74,
    },

    {
      title: "Comfort",

      score: 86,
    },

    {
      title: "Culture",

      score: 92,
    },

    {
      title: "Nature",

      score: 89,
    },
  ],

  destinations: [
    {
      id: "1",

      title: "Japan",

      image: kyoto,

      description: "Culture, cafés and slow cities.",
    },

    {
      id: "2",

      title: "Iceland",

      image: iceland,

      description: "Nature and quiet landscapes.",
    },

    {
      id: "3",

      title: "Mediterranean",

      image: beach,

      description: "Sea, sunsets and relaxed mornings.",
    },
  ],

  food: [
    {
      cuisine: "Italian",

      percentage: 92,
    },

    {
      cuisine: "Japanese",

      percentage: 84,
    },

    {
      cuisine: "Mediterranean",

      percentage: 89,
    },
  ],

  budget: {
    averageBudget: "₹1.9L",

    luxury: 32,

    comfort: 58,

    backpacking: 10,
  },

  insights: [
    {
      id: "1",

      title: "You travel happiest near the ocean.",

      description:
        "68% of your favorite memories happened within 5 km of the sea.",
    },

    {
      id: "2",

      title: "You prefer fewer destinations.",

      description:
        "Trips with fewer cities consistently receive higher ratings.",
    },
  ],

  predictions: [
    {
      id: "1",

      title: "Portugal",

      description:
        "Based on your memories, Portugal may become your favorite destination.",
    },

    {
      id: "2",

      title: "New Zealand",

      description:
        "Nature, photography and slower travel perfectly match your style.",
    },
  ],

  taste: [
    {
      cuisine: "Italian",

      percentage: 92,

      color: "#D97A54",
    },

    {
      cuisine: "Japanese",

      percentage: 84,

      color: "#6C8FA8",
    },

    {
      cuisine: "Mediterranean",

      percentage: 89,

      color: "#4D6A57",
    },
  ],

  rhythm: {
    averageBudget: "₹1.9L",

    luxury: 30,

    comfort: 60,

    backpacking: 10,
  },

  observations: [
    {
      id: "1",

      title: "You slow down near the sea.",

      description:
        "Your longest stays and highest-rated memories consistently happen in coastal destinations.",
    },

    {
      id: "2",

      title: "You value moments over checklists.",

      description:
        "You revisit cafés, walk local neighborhoods and spend less time rushing between landmarks.",
    },

    {
      id: "3",

      title: "Golden hour defines your memories.",

      description:
        "Most of your favorite photos are captured around sunrise or sunset.",
    },
  ],

  nextChapters: [
    {
      id: "1",

      destination: "Portugal",

      image: beach,

      reason:
        "Ocean, cafés and relaxed cities perfectly match your travel style.",
    },

    {
      id: "2",

      destination: "New Zealand",

      image: iceland,

      reason:
        "Nature, road trips and photography fit your strongest preferences.",
    },
  ],

  evolution: [
    {
      id: "1",

      year: "2022",

      title: "The Backpacker",

      subtitle: "Everything was new.",

      description:
        "You wanted to see everything. Fast trips, crowded itineraries and maximum exploration.",

      dominantTrait: "Adventure",

      percentage: 82,
    },

    {
      id: "2",

      year: "2023",

      title: "The Explorer",

      subtitle: "You started slowing down.",

      description:
        "Less sightseeing. More neighborhoods, cafés and conversations.",

      dominantTrait: "Culture",

      percentage: 88,
    },

    {
      id: "3",

      year: "2024",

      title: "The Story Collector",

      subtitle: "Moments became more important than places.",

      description:
        "Photography, local experiences and meaningful memories shaped your journeys.",

      dominantTrait: "Photography",

      percentage: 91,
    },

    {
      id: "4",

      year: "2026",

      title: "The Coastal Wanderer",

      subtitle: "Your current Travel DNA.",

      description:
        "You naturally choose slower destinations close to nature and the sea.",

      dominantTrait: "Slow Travel",

      percentage: 94,
    },

    {
      id: "5",

      year: "Future",

      title: "AI Prediction",

      subtitle: "Where Voyager thinks you're heading.",

      description:
        "Longer journeys, remote islands and immersive local living.",

      dominantTrait: "Immersion",

      percentage: 97,
    },
  ],
};
