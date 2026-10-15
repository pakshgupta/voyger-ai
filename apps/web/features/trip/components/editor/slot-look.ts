import { Moon, Sun, Sunrise, Sunset, type LucideIcon } from "lucide-react";

import type { TimeOfDay } from "../../types";

/** Each part of the day tinted like its light. */
export const SLOT_LOOK: Record<
  TimeOfDay,
  { Icon: LucideIcon; tone: string; band: string; ribbon: string }
> = {
  morning: {
    Icon: Sunrise,
    tone: "text-gold-700",
    band: "from-gold-100/70",
    ribbon: "bg-gold-300",
  },
  afternoon: {
    Icon: Sun,
    tone: "text-ocean-700",
    band: "from-ocean-50",
    ribbon: "bg-ocean-300",
  },
  evening: {
    Icon: Sunset,
    tone: "text-sunset-700",
    band: "from-sunset-50",
    ribbon: "bg-sunset-400",
  },
  night: {
    Icon: Moon,
    tone: "text-ocean-800",
    band: "from-ocean-100/60",
    ribbon: "bg-ocean-700",
  },
};
