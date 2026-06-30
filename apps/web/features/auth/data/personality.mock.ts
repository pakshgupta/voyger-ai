import nature from "@/assets/dest-iceland.jpg";
import culture from "@/assets/dest-kyoto.jpg";
import coastal from "@/assets/dest-santorini.jpg";
import food from "@/assets/memory-lisbon.jpg";

import type { PersonalityOption } from "../types";

export const personalityMock: PersonalityOption[] = [
  {
    id: "slow",

    title: "Slow Explorer",

    description:
      "You enjoy wandering neighborhoods, cafés and hidden streets more than rushing between attractions.",

    image: culture,
  },

  {
    id: "coastal",

    title: "Coastal Wanderer",

    description:
      "You naturally gravitate toward beaches, islands and peaceful ocean views.",

    image: coastal,
  },

  {
    id: "food",

    title: "Food Storyteller",

    description:
      "Every destination is remembered through local food, cafés and unforgettable meals.",

    image: food,
  },

  {
    id: "nature",

    title: "Nature Seeker",

    description:
      "Mountains, forests, waterfalls and open landscapes make you feel alive.",

    image: nature,
  },
];
