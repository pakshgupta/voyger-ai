import iceland from "@/assets/dest-iceland.jpg";
import kyoto from "@/assets/dest-kyoto.jpg";
import friends from "@/assets/memory-friends.jpg";
import lisbon from "@/assets/memory-lisbon.jpg";
import paris from "@/assets/memory-paris.jpg";

import type { MemoryResponse } from "../types";

export const memoryMock: MemoryResponse = {
  stats: {
    trips: 18,
    memories: 312,
    countries: 11,
  },

  years: [
    {
      year: 2026,

      trips: [
        {
          id: "paris",

          title: "Paris Escape",

          city: "Paris",

          country: "France",

          startDate: "12 Mar",

          endDate: "18 Mar",

          coverImage: paris,

          memoryCount: 24,

          favorite: true,

          summary:
            "Slow cafés, museums and beautiful mornings around the Seine.",

          mood: "comfort",

          aiSummary:
            "Your happiest food-focused journey. You slowed down and explored every neighborhood at your own pace.",

          tags: ["Food", "Museums", "Cafés"],
        },

        {
          id: "cape-town",

          title: "Cape Town Adventure",

          city: "Cape Town",

          country: "South Africa",

          startDate: "28 Jan",

          endDate: "3 Feb",

          coverImage: friends,

          memoryCount: 18,

          favorite: false,

          summary:
            "Road trips, sunsets and unforgettable evenings with friends.",

          mood: "adventure",

          aiSummary:
            "One of your most social trips with your highest shared-memory score.",

          tags: ["Friends", "Nature", "Road Trip"],
        },
      ],
    },

    {
      year: 2025,

      trips: [
        {
          id: "kyoto",

          title: "Kyoto Autumn",

          city: "Kyoto",

          country: "Japan",

          startDate: "4 Nov",

          endDate: "12 Nov",

          coverImage: kyoto,

          memoryCount: 31,

          favorite: true,

          summary:
            "Temples, gardens and quiet streets during the autumn season.",

          mood: "peaceful",

          aiSummary:
            "Your calmest journey. AI detected long walks and reflective journal entries.",

          tags: ["Culture", "Temples", "Photography"],
        },

        {
          id: "iceland",

          title: "Iceland Expedition",

          city: "Reykjavík",

          country: "Iceland",

          startDate: "17 Aug",

          endDate: "24 Aug",

          coverImage: iceland,

          memoryCount: 14,

          favorite: false,

          summary: "Waterfalls, northern lights and dramatic landscapes.",

          mood: "wonder",

          aiSummary:
            "This journey contains your highest-rated landscape photography.",

          tags: ["Nature", "Aurora", "Photography"],
        },

        {
          id: "lisbon",

          title: "Lisbon Getaway",

          city: "Lisbon",

          country: "Portugal",

          startDate: "9 May",

          endDate: "15 May",

          coverImage: lisbon,

          memoryCount: 27,

          favorite: true,

          summary:
            "Tram rides, pastel de nata and slow afternoons overlooking the city.",

          mood: "joy",

          aiSummary:
            "One of your most joyful trips with consistently positive journal entries.",

          tags: ["Food", "Coastal", "City Walks"],
        },
      ],
    },
  ],
};
