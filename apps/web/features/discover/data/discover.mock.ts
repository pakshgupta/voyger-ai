import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import morocco from "@/assets/dest-morocco.jpg";
import santorini from "@/assets/dest-santorini.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";

import type { DiscoverData } from "../types";

export const discoverMock: DiscoverData = {
  heroRecommendation: {
    id: "amalfi",

    title: "The Amalfi Coast",

    coverImage: santorini.src,

    destination: {
      city: "Amalfi Coast",
      country: "Italy",
      countryCode: "IT",

      coordinates: {
        latitude: 40.6333,
        longitude: 14.6029,
      },
    },

    recommendationScore: 94,

    aiConfidence: 97,

    generatedReason:
      "Based on your love for Lisbon, coastal cafés, slow mornings and photography, Voyager believes the Amalfi Coast is your perfect next journey.",

    travelWindow: {
      month: "Late April",
      averageTemperature: 22,
    },

    estimatedDuration: 8,

    estimatedBudget: {
      currency: "INR",
      amount: 180000,
      formatted: "₹1.8L",
    },

    weather: {
      temperature: 22,
      condition: "Sunny",
    },

    tags: ["Slow Travel", "Photography", "Food", "Coastal"],

    recommendationFactors: [
      {
        id: "style",

        title: "Travel Style",

        description: "Matches your slow & coastal travel pattern.",

        score: 98,
      },

      {
        id: "season",

        title: "Perfect Timing",

        description: "Weather reaches your preferred range in six weeks.",

        score: 95,
      },

      {
        id: "budget",

        title: "Budget Match",

        description: "Fits comfortably within your typical travel budget.",

        score: 92,
      },

      {
        id: "experience",

        title: "New Experiences",

        description: "Three quiet villages you've never explored.",

        score: 96,
      },
    ],

    basedOnTrips: [
      {
        tripId: "trip_lisbon",

        destination: "Lisbon",

        travelDate: "May 2025",

        reason:
          "You spent most of your time exploring local cafés and quiet streets.",

        coverImage: lisbon.src,
      },
    ],
  },

  recommendations: [
    {
      id: "kanazawa",

      title: "Kanazawa",

      coverImage: kyoto.src,

      destination: {
        city: "Kanazawa",
        country: "Japan",
        countryCode: "JP",

        coordinates: {
          latitude: 36.5613,
          longitude: 136.6562,
        },
      },

      recommendationScore: 89,

      aiConfidence: 94,

      generatedReason:
        "Quieter than Kyoto with beautiful gardens and a slower rhythm you'll enjoy.",

      travelWindow: {
        month: "Early May",
        averageTemperature: 19,
      },

      estimatedDuration: 10,

      estimatedBudget: {
        currency: "INR",
        amount: 210000,
        formatted: "₹2.1L",
      },

      weather: {
        temperature: 19,
        condition: "Pleasant",
      },

      tags: ["Culture", "Temples", "Food"],

      recommendationFactors: [],

      basedOnTrips: [],
    },

    {
      id: "faroe",

      title: "Faroe Islands",

      coverImage: iceland.src,

      destination: {
        city: "Faroe Islands",
        country: "Denmark",
        countryCode: "FO",

        coordinates: {
          latitude: 62.0,
          longitude: -6.8,
        },
      },

      recommendationScore: 86,

      aiConfidence: 91,

      generatedReason: "If Iceland felt magical, this feels even quieter.",

      travelWindow: {
        month: "August",
        averageTemperature: 14,
      },

      estimatedDuration: 6,

      estimatedBudget: {
        currency: "INR",
        amount: 240000,
        formatted: "₹2.4L",
      },

      weather: {
        temperature: 14,
        condition: "Cool",
      },

      tags: ["Nature", "Photography"],

      recommendationFactors: [],

      basedOnTrips: [],
    },

    {
      id: "essaouira",

      title: "Essaouira",

      coverImage: morocco.src,

      destination: {
        city: "Essaouira",
        country: "Morocco",
        countryCode: "MA",

        coordinates: {
          latitude: 31.5085,
          longitude: -9.7595,
        },
      },

      recommendationScore: 83,

      aiConfidence: 88,

      generatedReason:
        "Warm coastal colors and relaxed streets match your photography style.",

      travelWindow: {
        month: "March",
        averageTemperature: 21,
      },

      estimatedDuration: 5,

      estimatedBudget: {
        currency: "INR",
        amount: 130000,
        formatted: "₹1.3L",
      },

      weather: {
        temperature: 21,
        condition: "Sunny",
      },

      tags: ["Food", "Markets", "Beach"],

      recommendationFactors: [],

      basedOnTrips: [],
    },
  ],
};
